import jwt from "jsonwebtoken";

export const checkToken = (req, res, next) => {
  try {
    // getting token
    console.log("token in check token is: ", req.headers.authorization);
    const token = req.headers.authorization;

    if (!token) {
      return res.status(404).json({
        success: false,
        error: "unauthorized",
      });
    }

    console.log("decoded started")
    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);

    console.log(decoded);

    req.user = decoded;
    // console.log("User Id", req.user.id);

    next();
  }
  catch (error) {

    return res.status(401).json({
      success: false,
      error: "token expired",
      stack: error.stack,
    });
  }
};

// export const accessRefreshToken = (req,res,next) =>{
//   try{
//     const token = req.headers.authorization;  
//   }
// }
