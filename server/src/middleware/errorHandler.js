// Sends safe messages; details of unexpected errors stay in the server log
export function errorHandler(err, req, res, next) {
  let { status = 500, message } = err;
  if (err.name === 'ValidationError' || err.name === 'CastError') {
    status = 400;
    message = 'Some details are missing or wrong';
  }
  if (err.code === 11000) {
    status = 409;
    message = 'This already exists';
  }
  if (status === 500) {
    console.error(err);
    message = 'Something went wrong';
  }
  res.status(status).json({ message });
}
