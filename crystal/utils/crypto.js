import fetch from "node-fetch";
import crypto from "crypto";

export async function createCrypto(amount, order, env) {
 const body={amount:amount.toString(),currency:"USD",order_id:order};

 const sign=crypto.createHash("md5")
 .update(Buffer.from(JSON.stringify(body)).toString("base64")+env.CRYPTOMUS_API_KEY)
 .digest("hex");

 const res=await fetch("https://api.cryptomus.com/v1/payment",{
  method:"POST",
  headers:{merchant:env.CRYPTOMUS_MERCHANT,sign,"Content-Type":"application/json"},
  body:JSON.stringify(body)
 });

 return res.json();
}
