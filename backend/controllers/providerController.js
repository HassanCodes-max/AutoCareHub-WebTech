const ServiceProvider = require('../models/ServiceProvider');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { pick, escapeRegex, isValidId, paginate } = require('../utils/helpers');
const { logActivity } = require('../utils/activity');

const EDITABLE_FIELDS = [
  'name',
  'description',
  'categories',
  'services',
  'phone',
  'email',
  'website',
  'address',
  'area',
  'city',
  'location',
  'operatingHours',
  'isActive',
  'isVerified',
];

function buildFilter(query, { includeInactive = false } = {}) {
  const filter = includeInactive ? {} : { isActive: true };
  if (query.category) filter.categories = query.category;
  if (query.city) filter.city = new RegExp(`^${escapeRegex(query.city)}$`, 'i');
  if (query.status === 'active') filter.isActive = true;
  if (query.status === 'inactive') filter.isActive = false;
  if (query.q) {
    const rx = new RegExp(escapeRegex(query.q), 'i');
    filter.$or = [{ name: rx }, { services: rx }, { area: rx }, { address: rx }, { description: rx }];
  }
  return filter;
}

function normalise(body) {
  const data = pick(body, EDITABLE_FIELDS);
  ['services', 'categories'].forEach((key) => {
    if (typeof data[key] === 'string') data[key] = data[key].split(',');
    if (Array.isArray(data[key])) data[key] = data[key].map((s) => String(s).trim()).filter(Boolean);
  });
  if (Array.isArray(data.operatingHours)) {
    data.operatingHours = data.operatingHours.filter((h) => h && (h.days || h.hours));
  }
  if (data.location && (data.location.lat === '' || data.location.lng === '')) data.location = undefined;
  return data;
}

async function findProvider(id, { includeInactive = false } = {}) {
  if (!isValidId(id)) throw new ApiError(400, 'Invalid provider id.');
  const provider = await ServiceProvider.findById(id);
  if (!provider || (!includeInactive && !provider.isActive)) throw new ApiError(404, 'Service provider not found.');
  return provider;
}

// GET /api/providers?q=&category=&city=&sort=rating|name
exports.listProviders = asyncHandler(async (req, res) => {
  const sort = req.query.sort === 'name' ? { name: 1 } : { averageRating: -1, reviewCount: -1, name: 1 };
  const [providers, cities] = await Promise.all([
    ServiceProvider.find(buildFilter(req.query)).select('-reviews').sort(sort).lean(),
    ServiceProvider.distinct('city', { isActive: true }),
  ]);
  res.json({ success: true, data: providers, meta: { count: providers.length, cities: cities.sort() } });
});

// GET /api/providers/:id
exports.getProvider = asyncHandler(async (req, res) => {
  const provider = await findProvider(req.params.id);
  const data = provider.toObject();
  data.reviews = data.reviews.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json({ success: true, data });
});

// POST /api/providers/:id/reviews - one review per user; posting again updates it.
exports.addReview = asyncHandler(async (req, res) => {
  const provider = await findProvider(req.params.id);
  const { rating, comment = '' } = req.body;

  const existing = provider.reviews.find((r) => String(r.user) === String(req.user._id));
  if (existing) {
    existing.rating = rating;
    existing.comment = comment;
    existing.userName = req.user.name;
  } else {
    provider.reviews.push({ user: req.user._id, userName: req.user.name, rating, comment });
  }
  provider.recalculateRating();
  await provider.save();

  logActivity(req, 'provider.review', { entity: 'ServiceProvider', entityId: provider._id, details: `${rating} stars` });
  res.status(existing ? 200 : 201).json({
    success: true,
    data: { averageRating: provider.averageRating, reviewCount: provider.reviewCount, reviews: provider.reviews },
  });
});

// ---------------- Admin ----------------

// GET /api/admin/providers?q=&category=&status=&page=
exports.adminListProviders = asyncHandler(async (req, res) => {
  const filter = buildFilter(req.query, { includeInactive: true });
  const { page, limit, skip } = paginate(req.query);
  const [providers, total] = await Promise.all([
    ServiceProvider.find(filter).select('-reviews').sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    ServiceProvider.countDocuments(filter),
  ]);
  res.json({ success: true, data: providers, meta: { total, page, pages: Math.ceil(total / limit) || 1 } });
});

// GET /api/admin/providers/:id
exports.adminGetProvider = asyncHandler(async (req, res) => {
  const provider = await findProvider(req.params.id, { includeInactive: true });
  res.json({ success: true, data: provider });
});

// POST /api/admin/providers
exports.createProvider = asyncHandler(async (req, res) => {
  const provider = await ServiceProvider.create({ ...normalise(req.body), createdBy: req.user._id });
  logActivity(req, 'provider.create', { entity: 'ServiceProvider', entityId: provider._id, details: provider.name });
  res.status(201).json({ success: true, data: provider });
});

// PUT /api/admin/providers/:id
exports.updateProvider = asyncHandler(async (req, res) => {
  const provider = await findProvider(req.params.id, { includeInactive: true });
  Object.assign(provider, normalise(req.body));
  await provider.save();
  logActivity(req, 'provider.update', { entity: 'ServiceProvider', entityId: provider._id, details: provider.name });
  res.json({ success: true, data: provider });
});

// DELETE /api/admin/providers/:id
exports.deleteProvider = asyncHandler(async (req, res) => {
  const provider = await findProvider(req.params.id, { includeInactive: true });
  await provider.deleteOne();
  logActivity(req, 'provider.delete', { entity: 'ServiceProvider', entityId: provider._id, details: provider.name });
  res.json({ success: true, message: 'Service provider removed.' });
});

// DELETE /api/admin/providers/:id/reviews/:reviewId - moderation of inappropriate reviews.
exports.deleteReview = asyncHandler(async (req, res) => {
  const provider = await findProvider(req.params.id, { includeInactive: true });
  const review = provider.reviews.id(req.params.reviewId);
  if (!review) throw new ApiError(404, 'Review not found.');
  review.deleteOne();
  provider.recalculateRating();
  await provider.save();
  logActivity(req, 'provider.review_removed', { entity: 'ServiceProvider', entityId: provider._id, details: provider.name });
  res.json({ success: true, message: 'Review removed.' });
});
