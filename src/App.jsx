import { useState } from "react"
import Recherche from "./components/Recherche"
import Carte from "./components/Carte"
import Selection from "./components/Selection"
import { villes, restaurants, alentours, config } from "./services/recherche"

export default function App() {
  const [liste, setListe] = useState([])
  const [zone, setZone] = useState(null)
  const [lieux, setLieux] = useState([])
  const [selection, setSelection] = useState(null)
  const [message, setMessage] = useState("")
  const [charge, setCharge] = useState(false)

  async function charger(action) {
    setCharge(true)
    setMessage("Recherche en cours…")
    setListe([])
    try {
      await action()
    } catch (erreur) {
      setMessage(erreur.message.startsWith("Trop") ? erreur.message :
        "Recherche impossible. Vérifiez votre connexion et réessayez.")
    } finally {
      setCharge(false)
    }
  }

  function reinitialiser() {
    setListe([])
    setLieux([])
    setZone(null)
    setSelection(null)
    setMessage("")
  }

  function rechercher(texte) {
    reinitialiser()
    charger(async () => {
      const resultat = await villes(texte)
      setListe(resultat)
      setMessage(resultat.length ? "" : "Aucune ville trouvée en France.")
    })
  }

  function choisir(ville) {
    setZone(ville)
    setLieux([])
    setSelection(null)
    charger(async () => {
      const resultat = await restaurants(ville)
      setLieux(resultat)
      setMessage(resultat.length ? "" : "Aucun restaurant trouvé dans ce secteur.")
    })
  }

  function localiser(effacerChamp) {
    setListe([])
    if (!navigator.geolocation) return setMessage("Localisation indisponible. Saisissez une ville.")
    setCharge(true)
    setMessage("Localisation en cours…")
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        effacerChamp()
        choisir(alentours(coords.latitude, coords.longitude))
      },
      () => { setCharge(false); setMessage("Position inaccessible. Saisissez une ville.") },
      { timeout: 10000 }
    )
  }

  async function continuer() {
    try {
      const { borne } = await config()
      const lien = new URL(borne, document.baseURI)
      lien.searchParams.set("restaurant", selection.id)
      window.location.assign(lien)
    } catch {
      setMessage("La borne est indisponible.")
    }
  }

  return <main>
    <Carte zone={zone} lieux={lieux} selection={selection} choisir={setSelection}/>
    <Recherche charge={charge} liste={liste} rechercher={rechercher} choisir={choisir}
      localiser={localiser} modifier={reinitialiser} fermer={() => { setListe([]); if (!charge) setMessage("") }} />
    <div role="status" className="etat">{message}</div>
    <Selection restaurant={selection} continuer={continuer} retirer={() => setSelection(null)} />
  </main>
}
