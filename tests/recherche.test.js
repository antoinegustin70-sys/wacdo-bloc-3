import { test, expect, vi } from "vitest"
import { villes, restaurants, alentours, adresseRestaurant } from "../src/services/recherche"

test("Coordonnées, cache, filtre communal et exclusion des autres enseignes", async () => {
  const lieu = { osm_type:"way", osm_id:42, name:"McDonald's", type:"fast_food",
    lat:"45.43", lon:"4.39", display_name:"McDonald's, Saint-Étienne", address:{ city:"Saint-Étienne" } }
  const reponse = donnees => ({ ok:true, json:async () => donnees })
  const fetch = vi.fn().mockResolvedValueOnce(reponse({ nominatim:"https://exemple.test/search" }))
    .mockResolvedValueOnce(reponse([{ name:"Saint-Étienne", lat:"45.44", lon:"4.38",
      boundingbox:["45.3","45.5","4.1","4.7"], address:{ county:"Loire" } }]))
    .mockResolvedValueOnce(reponse([lieu,{ ...lieu, address:{ village:"La Ricamarie" } },
      { ...lieu, name:"Autre enseigne" }, { ...lieu, lat:"inconnue" }]))
  vi.stubGlobal("fetch", fetch)
  try {
    const [ville] = await villes("Saint-Étienne")
    expect(ville.zone).toBe("4.1,45.5,4.7,45.3")
    await villes("Saint-Étienne")
    expect(fetch).toHaveBeenCalledTimes(2)
    const selection = await restaurants(ville)
    expect(selection).toEqual([{ id:"way42", centre:[45.43,4.39], adresse:lieu.display_name, nom:lieu.name }])
    expect(fetch.mock.calls[2][0].searchParams.get("bounded")).toBe("1")
  } finally { vi.unstubAllGlobals() }
})

test("L’adresse utilise la voie et la commune sans inventer de numéro", () => {
  const lieu = { name:"McDonald's", address:{ road:"Rue du Port", postcode:"33000", city:"Bordeaux" } }
  expect(adresseRestaurant(lieu)).toBe("McDonald's, Rue du Port, 33000 Bordeaux")
  lieu.address.house_number = "14"
  expect(adresseRestaurant(lieu)).toBe("McDonald's, 14 Rue du Port, 33000 Bordeaux")
})

test("La recherche autour de soi arrondit le secteur transmis", () => {
  const secteur = alentours(45.438125,4.398673)
  expect(secteur.zone).toBe("4.32,45.50,4.48,45.38")
})
