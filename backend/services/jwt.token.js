// creating simple token

export function jwtToken(header, secretKey, expiryTime) {
  console.log("token is runnning.......", header, secretKey);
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
