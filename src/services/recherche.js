let prochaineRequete = 0
const cache = new Map()
let configuration

export async function config() {
  if (!configuration) {
    const reponse = await fetch("./config.json")
    if (!reponse.ok) throw new Error("Configuration indisponible.")
    const valeurs = await reponse.json()
    configuration = {
      nominatim: import.meta.env.VITE_NOMINATIM || valeurs.nominatim,
      borne: import.meta.env.VITE_BORNE || valeurs.borne
    }
  }
  return configuration
}

// Les deux recherches partagent la même file et le même cache en mémoire.
async function chercher(parametres) {
  const { nominatim } = await config()
  const url = new URL(nominatim, document.baseURI)
  url.search = new URLSearchParams({
    format: "jsonv2", addressdetails: 1, countrycodes: "fr",
    "accept-language": "fr", ...parametres
  })
  const cle = url.href
  if (cache.has(cle)) return cache.get(cle)
  const attente = Math.max(0, prochaineRequete - Date.now())
  prochaineRequete = Date.now() + attente + 1100
  if (attente) await new Promise(resolve => setTimeout(resolve, attente))

  const reponse = await fetch(url, { signal: AbortSignal.timeout(12000) })
  if (reponse.status === 429) throw new Error("Trop de recherches. Réessayez dans un instant.")
  if (!reponse.ok) throw new Error("Recherche indisponible.")
  const donnees = await reponse.json()
  if (!Array.isArray(donnees)) throw new Error("Résultat invalide.")
  cache.set(cle, donnees)
  return donnees
}

function position(lieu) {
  return [Number(lieu.lat), Number(lieu.lon)]
}

function coordonneesValides(lieu) {
  const [lat, lon] = position(lieu)
  return lieu.lat != null && lieu.lon != null && Math.abs(lat) <= 90 && Math.abs(lon) <= 180
}

export async function villes(saisie) {
  const resultats = await chercher({ city: saisie.trim(), limit: 8, featureType: "city" })
  const propositions = []
  for (const lieu of resultats) {
    if (!lieu?.name || !coordonneesValides(lieu) || !Array.isArray(lieu.boundingbox)
        || lieu.boundingbox.length !== 4 || !lieu.boundingbox.every(n => Number.isFinite(Number(n)))) continue
    const [sud, nord, ouest, est] = lieu.boundingbox
    const adresse = lieu.address || {}
    const libelle = [lieu.name, adresse.county, adresse.state, adresse.postcode].filter(Boolean).join(", ")
    if (!propositions.some(ville => ville.libelle === libelle)) {
      propositions.push({
        nom: lieu.name, libelle, centre: position(lieu),
        zone: [ouest, nord, est, sud].join(",")
      })
    }
  }
  return propositions
}

function normaliser(texte) {
  return texte.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]/g, "")
}

export function adresseRestaurant(lieu) {
  const a = lieu.address || {}
  const ville = a.city || a.town || a.village || a.municipality
  const voie = a.road || a.pedestrian || a.square
  if (!voie || !ville) return lieu.display_name
  const rue = [a.house_number, voie].filter(Boolean).join(" ")
  const commune = [a.postcode, ville].filter(Boolean).join(" ")
  return [lieu.name, rue, commune].join(", ")
}

export async function restaurants(ville) {
  const resultats = await chercher({
    q: "McDonald's", limit: 40, viewbox: ville.zone, bounded: 1
  })
  return resultats.filter(lieu => {
    if (!lieu?.osm_id || !coordonneesValides(lieu) || !adresseRestaurant(lieu)) return false
    const a = lieu.address || {}
    const commune = a.city || a.town || a.village || a.municipality
    // Un rectangle peut couvrir plusieurs communes, y compris une banlieue.
    const bonneVille = !ville.nom || (commune && normaliser(commune) === normaliser(ville.nom))
    return bonneVille && normaliser(lieu.name || "").startsWith("mcdonalds")
      && ["fast_food", "restaurant"].includes(lieu.type)
  }).map(lieu => ({
    id: lieu.osm_type + lieu.osm_id, centre: position(lieu),
    adresse: adresseRestaurant(lieu), nom: lieu.name
  }))
}

export function alentours(latitude, longitude) {
  // On transmet un secteur arrondi, sans envoyer la position GPS exacte.
  const lat = Number(latitude.toFixed(2))
  const lon = Number(longitude.toFixed(2))
  return {
    centre: [latitude, longitude], libelle: "À proximité",
    zone: [lon - 0.08, lat + 0.06, lon + 0.08, lat - 0.06].map(n => n.toFixed(2)).join(",")
  }
}
