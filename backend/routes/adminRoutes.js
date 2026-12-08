const express = require('express');
const Customer = require('../models/Customer');
const Hub = require('../models/Hub');
const Parcel = require('../models/Parcel');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const cache = require('../utils/cache');

const router = express.Router();
const HUBS_CACHE_KEY = 'hubs:all';

// All admin routes require valid JWT + role 'admin'
router.use(authGuard, authorize('admin'));

// GET /api/v1/admin/overview - System-wide analytics & counts
router.get('/overview', async (req, res, next) => {
  try {
    const [users, hubs, parcels] = await Promise.all([
      Customer.find().select('role').lean(),
      Hub.find().select('isOperational').lean(),
      Parcel.find().select('status charge').lean(),
    ]);

    const totalRevenue = parcels
      .filter((p) => p.status !== 'cancelled')
      .reduce((sum, p) => sum + (p.charge || 0), 0);

    return res.status(200).json({
      success: true,
      overview: {
        totalUsers: users.length,
        customersCount: users.filter((u) => u.role === 'customer').length,
        agentsCount: users.filter((u) => u.role === 'agent').length,
        adminsCount: users.filter((u) => u.role === 'admin').length,
        totalHubs: hubs.length,
        operationalHubs: hubs.filter((h) => h.isOperational).length,
        totalParcels: parcels.length,
        deliveredParcels: parcels.filter((p) => p.status === 'delivered').length,
        activeParcels: parcels.filter((p) =>
          ['booked', 'in-transit', 'out-for-delivery'].includes(p.status)
        ).length,
        cancelledParcels: parcels.filter((p) => p.status === 'cancelled').length,
        totalRevenue,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/v1/admin/users - List all registered accounts
router.get('/users', async (req, res, next) => {
  try {
    const users = await Customer.find()
      .select('name email phone role createdAt')
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      users,
    });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/v1/admin/users/:id/role - Change user role (customer | agent | admin)
router.patch('/users/:id/role', async (req, res, next) => {
  try {
    const { role } = req.body || {};
    const allowedRoles = ['customer', 'agent', 'admin'];

    if (!allowedRoles.includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Role must be one of: customer, agent, admin.',
      });
    }

    if (req.params.id === req.user.id && role !== 'admin') {
      return res.status(400).json({
        success: false,
        message: 'You cannot demote your own active admin account.',
      });
    }

    const user = await Customer.findByIdAndUpdate(
      req.params.id,
      { role },
      { returnDocument: 'after', runValidators: true }
    ).select('name email phone role createdAt');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    return res.status(200).json({
      success: true,
      user,
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/v1/admin/hubs - Add a new regional hub and invalidate hubs cache
router.post('/hubs', async (req, res, next) => {
  try {
    const { name, city, pincode, isOperational = true } = req.body || {};
    const hub = await Hub.create({ name, city, pincode, isOperational });
    cache.del(HUBS_CACHE_KEY);

    return res.status(201).json({
      success: true,
      hub,
    });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/v1/admin/hubs/:id/toggle - Toggle hub operational status and invalidate cache
router.patch('/hubs/:id/toggle', async (req, res, next) => {
  try {
    const hub = await Hub.findById(req.params.id);
    if (!hub) {
      return res.status(404).json({
        success: false,
        message: 'Hub not found.',
      });
    }

    hub.isOperational = !hub.isOperational;
    await hub.save();
    cache.del(HUBS_CACHE_KEY);

    return res.status(200).json({
      success: true,
      hub,
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/v1/admin/parcels - View all system parcels
router.get('/parcels', async (req, res, next) => {
  try {
    const parcels = await Parcel.find()
      .sort({ createdAt: -1 })
      .populate('originHubId', 'name city')
      .populate('customerId', 'name email')
      .lean();

    return res.status(200).json({
      success: true,
      parcels,
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
