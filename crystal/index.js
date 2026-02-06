import {Client,GatewayIntentBits,ActionRowBuilder,ButtonBuilder,ButtonStyle,EmbedBuilder,PermissionsBitField} from "discord.js";
import express from "express";
import dotenv from "dotenv";
import fs from "fs";
import {v4 as uuid} from "uuid";
import {createCrypto} from "./utils/crypto.js";
import {createInvoice} from "./utils/invoice.js";

dotenv.config();

const app=express();
app.use(express.json());
app.use(express.static("public"));

const products=JSON.parse(fs.readFileSync("./data/products.json"));
const settings=JSON.parse(fs.readFileSync("./config/settings.json"));

const client=new Client({
 intents:[GatewayIntentBits.Guilds,GatewayIntentBits.GuildMessages,GatewayIntentBits.MessageContent]
});

app.get("/",(_,res)=>res.send("Crystal Store Online"));

client.once("ready",()=>console.log("Logged in as",client.user.tag));

client.on("interactionCreate",async i=>{
 if(!i.isButton())return;

 if(i.customId==="open"){
  const ch=await i.guild.channels.create({
   name:`ticket-${i.user.username}`,
   parent:process.env.TICKET_CATEGORY,
   permissionOverwrites:[
    {id:i.guild.id,deny:[PermissionsBitField.Flags.ViewChannel]},
    {id:i.user.id,allow:[PermissionsBitField.Flags.ViewChannel]}
   ]
  });

  const row=new ActionRowBuilder();
  products.forEach(p=>row.addComponents(
    new ButtonBuilder().setCustomId(`prod_${p.id}`).setLabel(p.name).setEmoji(p.emoji).setStyle(ButtonStyle.Secondary)
  ));

  ch.send({content:settings.welcome,components:[row]});
  i.reply({content:"تم فتح التكت",ephemeral:true});
 }

 if(i.customId.startsWith("prod_")){
  const id=i.customId.split("_")[1];
  const prod=products.find(p=>p.id===id);

  const row=new ActionRowBuilder().addComponents(
   new ButtonBuilder().setCustomId(`crypto_${id}`).setLabel("Crypto").setEmoji("🪙").setStyle(ButtonStyle.Success),
   new ButtonBuilder().setLabel("Stripe").setStyle(ButtonStyle.Link).setURL(prod.stripe)
  );

  i.channel.send({embeds:[new EmbedBuilder().setTitle(prod.name).setDescription("اختر طريقة الدفع")],components:[row]});
 }

 if(i.customId.startsWith("crypto_")){
  const id=i.customId.split("_")[1];
  const prod=products.find(p=>p.id===id);
  const order=uuid();
  const pay=await createCrypto(prod.price,order,process.env);
  i.channel.send(`رابط الدفع:\n${pay.result.url}`);
 }
});

client.on("messageCreate",async m=>{
 if(m.content==="+dn" && m.channel.name.startsWith("ticket")){
  const file=`./invoices/${uuid()}.pdf`;
  createInvoice({buyer:m.channel.name,store:settings.storeName,status:"Paid"},file);
  await m.channel.send({files:[file]});
  const log=await client.channels.fetch(process.env.LOG_CHANNEL);
  log.send(`عملية جديدة: ${m.channel.name}`);
  m.channel.delete();
 }
});

client.login(process.env.DISCORD_TOKEN);
app.listen(process.env.PORT||20180);
