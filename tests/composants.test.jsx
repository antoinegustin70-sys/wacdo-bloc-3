import { afterEach, expect, test, vi } from "vitest"
import { cleanup, render, fireEvent, screen } from "@testing-library/react"
import Recherche from "../src/components/Recherche"
import Selection from "../src/components/Selection"
import Carte, { Cadrage } from "../src/components/Carte"
import App from "../src/App"
import * as service from "../src/services/recherche"

const carte = vi.hoisted(() => ({ setView: vi.fn(), fitBounds: vi.fn(), closePopup: vi.fn() }))
vi.mock("react-leaflet", () => ({
  MapContainer: ({ children }) => <div>{children}</div>,
  TileLayer: () => null,
  Marker: ({ children, title }) => <section aria-label={title}>{children}</section>,
  Popup: ({ children }) => <div>{children}</div>,
  useMap: () => carte
}))

const ville = { nom:"Lyon", libelle:"Lyon, Rhône", centre:[45.76, 4.83] }
const restaurant = { id:"node2", centre:[45.76, 4.82], adresse:"McDonald's, rue de la République, Lyon" }

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.clearAllMocks()
})

test("Recherche ne contacte le service qu’à la validation et transmet la ville choisie", () => {
  const rechercher = vi.fn(), choisir = vi.fn()
  render(<Recherche liste={[ville]} rechercher={rechercher} choisir={choisir} modifier={vi.fn()} fermer={vi.fn()} />)
  fireEvent.change(screen.getByRole("searchbox"), { target:{ value:" Lyon " } })
  expect(rechercher).not.toHaveBeenCalled()
  fireEvent.submit(screen.getByRole("search"))
  expect(rechercher).toHaveBeenCalledWith("Lyon")
  fireEvent.click(screen.getByText(ville.libelle))
  expect(choisir).toHaveBeenCalledWith(ville)
})

test("Selection propose de continuer seulement après le choix", () => {
  const continuer = vi.fn()
  const vue = render(<Selection />)
  expect(screen.queryByText("Continuer")).toBeNull()
  vue.rerender(<Selection restaurant={restaurant} continuer={continuer} />)
  expect(screen.getByText(restaurant.adresse)).toBeTruthy()
  fireEvent.click(screen.getByText("Continuer"))
  expect(continuer).toHaveBeenCalledOnce()
})

test("Carte associe le bouton au bon restaurant", () => {
  const choisir = vi.fn()
  render(<Carte zone={ville} lieux={[restaurant]} choisir={choisir} />)
  fireEvent.click(screen.getByText("Sélectionner"))
  expect(choisir).toHaveBeenCalledWith(restaurant)
})

test("Cadrage centre la ville puis englobe ses marqueurs", () => {
  const vue = render(<Cadrage zone={ville} lieux={[]} />)
  expect(carte.setView).toHaveBeenCalledWith(ville.centre,13)
  vue.rerender(<Cadrage zone={ville} lieux={[restaurant]} />)
  expect(carte.fitBounds).toHaveBeenCalledWith([ville.centre,restaurant.centre], expect.any(Object))
})

test("App passe de la recherche au choix et permet de revenir en arrière", async () => {
  vi.spyOn(service, "villes").mockResolvedValue([ville])
  vi.spyOn(service, "restaurants").mockResolvedValue([restaurant])
  render(<App />)
  fireEvent.change(screen.getByRole("searchbox"), { target:{ value:"Lyon" } })
  fireEvent.submit(screen.getByRole("search"))
  fireEvent.click(await screen.findByText(ville.libelle))
  fireEvent.click(await screen.findByText("Sélectionner"))
  expect(screen.getByText("Restaurant sélectionné")).toBeTruthy()
  fireEvent.click(screen.getByLabelText("Retirer la sélection"))
  expect(screen.getByText("Aucun restaurant sélectionné")).toBeTruthy()
})

test("Changer de ville retire le restaurant et ses marqueurs", async () => {
  vi.spyOn(service, "villes").mockResolvedValue([ville])
  vi.spyOn(service, "restaurants").mockResolvedValue([restaurant])
  render(<App />)
  fireEvent.change(screen.getByRole("searchbox"), { target:{ value:"Lyon" } })
  fireEvent.submit(screen.getByRole("search"))
  fireEvent.click(await screen.findByText(ville.libelle))
  fireEvent.click(await screen.findByText("Sélectionner"))
  fireEvent.change(screen.getByRole("searchbox"), { target:{ value:"Dijon" } })
  expect(screen.queryByText("Continuer")).toBeNull()
  expect(screen.queryByText("Sélectionner")).toBeNull()
  expect(service.villes).toHaveBeenCalledOnce()
})

test("App propose une nouvelle tentative après un incident réseau", async () => {
  vi.spyOn(service,"villes").mockRejectedValueOnce(new Error("réseau")).mockResolvedValueOnce([])
  render(<App />)
  fireEvent.change(screen.getByRole("searchbox"), { target:{ value:"Lyon" } })
  fireEvent.submit(screen.getByRole("search"))
  await screen.findByText(/Recherche impossible/)
  fireEvent.submit(screen.getByRole("search"))
  await screen.findByText(/Aucune ville/)
})

test("App permet de rechercher manuellement si la position est refusée", () => {
  Object.defineProperty(navigator, "geolocation", { configurable:true,
    value:{ getCurrentPosition: (ok, echec) => echec() } })
  render(<App />)
  fireEvent.change(screen.getByRole("searchbox"), { target:{ value:"Bordeaux" } })
  fireEvent.click(screen.getByLabelText("Chercher autour de moi"))
  expect(screen.getByRole("searchbox").value).toBe("Bordeaux")
  expect(screen.getByText(/Position inaccessible/)).toBeTruthy()
  expect(screen.getByRole("searchbox").readOnly).toBe(false)
})
