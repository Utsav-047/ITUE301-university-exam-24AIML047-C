const mongoose = require('mongoose');

const parcelSchema = new mongoose.Schema(
  {
    trackingId: { type: String, required: true, unique: true },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      required: [true, 'customerId is required'],
    },
    originHubId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hub',
      required: [true, 'originHubId is required'],
    },
    destinationCity: {
      type: String,
      required: [true, 'destinationCity is required'],
      trim: true,
    },
    weightKg: {
      type: Number,
      required: [true, 'weightKg is required'],
      min: [0.1, 'weightKg must be at least 0.1 kg'],
      max: [30, 'weightKg cannot exceed 30 kg'],
    },
    serviceType: {
      type: String,
      enum: {
        values: ['standard', 'express'],
        message: 'serviceType must be standard or express',
      },
      default: 'standard',
    },
    charge: {
      type: Number,
      required: true,
      min: [0, 'charge cannot be negative'],
    },
    status: {
      type: String,
      enum: ['booked', 'in-transit', 'out-for-delivery', 'delivered', 'cancelled'],
      default: 'booked',
    },
  },
  { timestamps: true }
);

parcelSchema.index({ customerId: 1, createdAt: -1 });

module.exports = mongoose.model('Parcel', parcelSchema);
