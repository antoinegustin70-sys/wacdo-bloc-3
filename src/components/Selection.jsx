// Le bandeau reste visible au-dessus de la carte, même avant le premier choix.
export default function Selection({ restaurant, continuer, retirer }) {
  return <section className="selection" aria-live="polite">
    {!restaurant ? <h1>Aucun restaurant sélectionné</h1> : <>
      <h1>Restaurant sélectionné</h1>
      <button className="retirer" aria-label="Retirer la sélection" onClick={retirer}>×</button>
      <p>{restaurant.adresse}</p>
      <button className="jaune" onClick={continuer}>Continuer</button>
    </>}
  </section>
}
