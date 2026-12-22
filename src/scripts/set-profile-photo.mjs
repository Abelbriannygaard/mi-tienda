// scripts/set-profile-photo.mjs
import { readFile } from "node:fs/promises";

const V = "v27.0"; // revisá la versión vigente de la Graph API
const { META_APP_ID, META_TOKEN, PHONE_NUMBER_ID } = process.env;

const bytes = await readFile("./perfil.jpg");

// 1. Crear sesión de subida
const session = await fetch(
  `https://graph.facebook.com/${V}/${META_APP_ID}/uploads?file_name=perfil.jpg&file_length=${bytes.length}&file_type=image/jpeg`,
  { method: "POST", headers: { Authorization: `Bearer ${META_TOKEN}` } }
).then((r) => r.json());

// 2. Subir la imagen y obtener el handle
const upload = await fetch(`https://graph.facebook.com/${V}/${session.id}`, {
  method: "POST",
  headers: { Authorization: `OAuth ${META_TOKEN}`, file_offset: "0" },
  body: bytes,
}).then((r) => r.json());

// 3. Asignar la foto al número de WhatsApp
const res = await fetch(
  `https://graph.facebook.com/${V}/${PHONE_NUMBER_ID}/whatsapp_business_profile`,
  {
    method: "POST",
    headers: {
      Authorization: `Bearer ${META_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      profile_picture_handle: upload.h,
    }),
  }
).then((r) => r.json());

console.log(res); // { success: true } si salió bien