import mongoose from 'mongoose';
const schema=new mongoose.Schema({workerId:{type:mongoose.Schema.Types.ObjectId,required:true},bookingId:{type:mongoose.Schema.Types.ObjectId,required:true,index:true},start:{type:Date,required:true}},{timestamps:true});
schema.index({workerId:1,start:1},{unique:true});
export default mongoose.model('BookingSlot',schema);
