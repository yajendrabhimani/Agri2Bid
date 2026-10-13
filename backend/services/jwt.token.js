// creating simple token
import jwt from "jsonwebtoken";

export function jwtToken(header, secretKey, expiryTime) {
  console.log("token is runnning.......", header, secretKey, expiryTime);
  const token = jwt.sign(
    // "header" of token
    { userId: header },

    // "payload" of token
    secretKey,

    // "expiry time" for the token  
    {
      expiresIn: expiryTime,
    },
  );

  console.log("toke: ", token);

  return token;
}
