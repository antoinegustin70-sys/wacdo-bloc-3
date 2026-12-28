import { useState } from "react"

// Le formulaire attend la validation. La frappe seule ne lance aucun appel.
export default function Recherche({ charge, liste, rechercher, choisir, localiser, modifier, fermer }) {
  const [texte, setTexte] = useState("")
  function envoyer(event) {
    event.preventDefault()
    if (texte.trim().length >= 2 && !charge) rechercher(texte.trim())
  }

  return <section className="recherche" aria-label="Recherche">
    <form onSubmit={envoyer} role="search">
      <label htmlFor="ville">Rechercher un restaurant</label>
      <div className="champ">
        <input id="ville" type="search" value={texte} autoComplete="off"
          placeholder="Nom de la ville" minLength={2} maxLength={90} required
          readOnly={charge}
          onKeyDown={e => { if (e.key === "Escape") fermer() }}
          onChange={e => { setTexte(e.target.value); modifier() }} />
        <button disabled={charge || texte.trim().length < 2} aria-label="Rechercher" title="Rechercher">
          <svg viewBox="0 0 24 24"><circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/></svg>
        </button>
      </div>
    </form>
    {liste.length > 0 && <ul aria-label="Villes trouvées">
      {liste.map(ville => <li key={ville.libelle}>
        <button onClick={() => { setTexte(ville.nom); choisir(ville) }}>{ville.libelle}</button>
      </li>)}
    </ul>}
    <button className="position" type="button" disabled={charge} title="Autour de moi"
      aria-label="Chercher autour de moi" onClick={() => localiser(() => setTexte(""))}>
      <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4"/></svg>
    </button>
  </section>
}
