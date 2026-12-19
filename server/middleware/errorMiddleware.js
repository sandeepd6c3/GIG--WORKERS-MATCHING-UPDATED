export const errorMiddleware = (err, req, res, next) => {
  if (res.headersSent) return next(err);
  let status = err.statusCode || err.status || 500;
  let message = status < 500 ? err.message : 'Something went wrong. Please try again.';
  if (err.name === 'MulterError') {status=400;message='Invalid document upload';}
  if (err.name === 'CastError' || err.name === 'ValidationError') {
    status = 400; message = 'Invalid request data';
  }
  if (err.code === 11000) { status = 409; message = 'This record already exists'; }
  if (err.name === 'MongoServerSelectionError' || err.name === 'MongoNetworkError') {
    status = 503; message = 'Database temporarily unavailable';
  }
  if (!Number.isInteger(status) || status < 400 || status > 599) status = 500;
  if (status >= 500) console.error('Request failed', {method:req.method,path:req.path,status,type:err.name});
  res.status(status).json({status:'error',message:status === 503 ? 'Service temporarily unavailable' : message});
};
