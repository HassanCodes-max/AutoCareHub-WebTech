const Vehicle = require('../models/Vehicle');
const ApiError = require('./ApiError');
const { isValidId } = require('./helpers');

// Returns the vehicle only when it belongs to the user; otherwise 404 so ids of other users are not revealed.
async function findOwnedVehicle(userId, vehicleId) {
  if (!isValidId(vehicleId)) throw new ApiError(400, 'Invalid vehicle id.');
  const vehicle = await Vehicle.findOne({ _id: vehicleId, owner: userId });
  if (!vehicle) throw new ApiError(404, 'Vehicle not found.');
  return vehicle;
}

async function findOwnedDoc(Model, userId, id, label) {
  if (!isValidId(id)) throw new ApiError(400, `Invalid ${label.toLowerCase()} id.`);
  const doc = await Model.findOne({ _id: id, owner: userId });
  if (!doc) throw new ApiError(404, `${label} not found.`);
  return doc;
}

module.exports = { findOwnedVehicle, findOwnedDoc };
