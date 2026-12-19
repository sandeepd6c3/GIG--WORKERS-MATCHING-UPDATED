import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema(
  {
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    workerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Worker', required: true },
    customerName: String,
    workerName: String,
    workerAvatar: String,
    category: String,
    date: { type: Date, required: true },
    time: String,
    hours: { type: Number, default: 2 },
    totalAmount: { type: Number, required: true, min: 0.01 },
    address: { type: String, required: true },
    notes: String,
    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected', 'in_progress', 'completed', 'cancelled'],
      default: 'pending'
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'completed', 'failed', 'refunded'],
      default: 'pending'
    },
    razorpayOrderId: {type:String,default:null},
    paymentOrderPending: {type:Boolean,default:false},
    paymentId: {
      type: String,
      default: null
    }
  },
  { timestamps: true }
);

bookingSchema.index({razorpayOrderId:1},{unique:true,partialFilterExpression:{razorpayOrderId:{$type:"string"}}});
bookingSchema.index({paymentId:1},{unique:true,partialFilterExpression:{paymentId:{$type:"string"}}});
bookingSchema.index({customerId:1,createdAt:-1});
bookingSchema.index({workerId:1,createdAt:-1});
const Booking = mongoose.model('Booking', bookingSchema);
export default Booking;
