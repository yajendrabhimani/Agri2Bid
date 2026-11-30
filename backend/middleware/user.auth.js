// middleware/user.auth.js
import jwt from "jsonwebtoken";

export const checkToken = (req, res, next) => {
    const header = req.headers.authorization;

    if (!header) {
        return res.status(401).json({
            success: false,
            error: "unauthorized",
            message: "Please log in to continue.",
        });
    }

    // works with the raw token you send today and with "Bearer <token>"
    const token = header.startsWith("Bearer ") ? header.slice(7) : header;

    try {
        req.user = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
        return next();
    } catch (error) {
        if (error.name === "TokenExpiredError") {
            return res.status(401).json({
                success: false,
                error: "token expired",
                message: "Your session has expired. Please log in again.",
            });
        }

        return res.status(401).json({
            success: false,
            error: "invalid token",
            message: "Invalid session. Please log in again.",
        });
    }
};





// import jwt from "jsonwebtoken";

// export const checkToken = (req, res, next) => {
//   try {
//     // getting token
//     console.log("token in check token is: ", req.headers.authorization);
//     const token = req.headers.authorization;

//     if (!token) {
//       return res.status(404).json({
//         success: false,
//         error: "unauthorized",
//       });
//     }

//     console.log("decoded started")
//     const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);

//     console.log(decoded);

//     req.user = decoded;
//     // console.log("User Id", req.user.id);

//     next();
//   }
//   catch (error) {

//     return res.status(401).json({
//       success: false,
//       error: "token expired",
//       stack: error.stack,
//     });
//   }
// };

// // export const accessRefreshToken = (req,res,next) =>{
// //   try{
// //     const token = req.headers.authorization;  
// //   }
// // }
