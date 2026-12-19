# 1. Project Overview

**Project:** AutoCare Hub – Vehicle Maintenance and Service Management Platform
**Tagline:** *Your Vehicle. Your Maintenance. One Place.*
**Course:** Web Technologies (5th Semester, CS-05-A), Institute of Space Technology, Islamabad
**Instructor:** Mr. Mian Muhammad Talha
**Team:** AutoSync – Mudasir Ahmed (240201031, Team Lead), M. Hamza Tariq (240201055), Hassan Ali (240201075)

## Problem

Most vehicle owners in Pakistan keep service history in their heads, on workshop receipts or in a notebook. As a result:

- oil changes, brake checks and tyre replacements are missed or done late;
- owners do not know how much a vehicle really costs them per month or year;
- there is no single list of trusted workshops with contact details and ratings;
- general maintenance advice online is not tied to the owner's own vehicle and history.

## Solution

AutoCare Hub is a web application where a vehicle owner can:

1. register multiple vehicles (cars, SUVs, motorcycles, etc.);
2. record every service with cost, parts, workshop and mileage;
3. track all vehicle expenses (fuel, maintenance, repairs, insurance, registration …) and view monthly / yearly reports;
4. get date- and mileage-based reminders that turn *Due Soon* and *Overdue* automatically;
5. find service providers by category and city, see contact details and location, and leave reviews;
6. ask an AI Vehicle Care Assistant questions that are answered using **their own vehicle data** from the database.

An administrator manages users, service providers and monitors platform activity from a separate admin panel.

## Target users

| User | Needs |
|---|---|
| Vehicle owner | Keep records, control costs, never miss a service, find a workshop, get guidance |
| Administrator | Manage accounts and the provider directory, monitor platform usage |

## Objectives

- Build a complete, working MERN application with a REST API and a responsive React frontend.
- Apply secure authentication (bcrypt + JWT), role-based access and server-side validation.
- Connect modules so that one action updates all related data (a service record creates its expense and its next reminder).
- Present real data with dashboards and charts.
- Integrate a generative-AI API safely (key only on the server, context from MongoDB, disclaimer).

## Scope and honest limitations

| Included | Not included |
|---|---|
| In-app reminders with automatic status | Email / SMS / push notifications |
| Provider location via OpenStreetMap links and coordinates | Live GPS tracking or route navigation |
| Image **URLs** for vehicles and profile pictures | File uploads / cloud image storage |
| AI assistant through Gemini or OpenAI (requires the administrator's API key) | AI diagnosis guarantees – answers are informational only |
| Fictional sample providers for demonstration | Real business listings or online booking |
