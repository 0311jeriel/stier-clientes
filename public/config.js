// Configuración de Firebase del proyecto stier-clientes (Consola de Firebase > Configuración del proyecto > Tus apps > Web).
// Estos valores son públicos por diseño: lo que protege los datos son las reglas de firestore.rules.
export const firebaseConfig = {
  apiKey: "AIzaSyCCushFru-J03NIvt8aANm2uwdbBsf6oX4",
  authDomain: "stier-clientes.firebaseapp.com",
  projectId: "stier-clientes",
  storageBucket: "stier-clientes.firebasestorage.app",
  messagingSenderId: "122253403693",
  appId: "1:122253403693:web:62ab3307a91337ddf8faa4"
};

// La cuenta del coach: ve a todos los clientes, aprueba, asigna planes y chatea con todos.
// Si la cambias aquí, cámbiala también en firestore.rules (función esCoach).
export const COACH = "0311jerielm@gmail.com";

// Llave pública de las notificaciones push (la privada vive solo en GitHub Secrets y en avisos/.secretos)
export const VAPID = "BJN--Jo5uuuHTvk5vCFEwhji0KgkE4nrojO5w0vKVDiBErcMI8UeLbCPrfe3ZLePIKicfqQIY39KxPfDJ-GkUGw";
