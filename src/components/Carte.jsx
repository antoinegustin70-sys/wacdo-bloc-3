import { useEffect } from "react"
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet"
import L from "leaflet"
import marqueur from "leaflet/dist/images/marker-icon.png"
import ombre from "leaflet/dist/images/marker-shadow.png"

const icone = L.icon({ iconUrl: marqueur, shadowUrl: ombre, iconSize: [25, 41],
  iconAnchor: [12, 41], popupAnchor: [0, -36] })

// MapContainer conserve son centre initial. On déplace ensuite la carte existante.
export function Cadrage({ zone, lieux, selection }) {
  const carte = useMap()
  useEffect(() => {
    carte.closePopup()
    if (selection) carte.setView(selection.centre, 16)
    else if (zone && lieux.length) {
      carte.fitBounds([zone.centre, ...lieux.map(lieu => lieu.centre)], {
        paddingTopLeft: [40, 145], paddingBottomRight: [40, 100], maxZoom: 15
      })
    } else if (zone) carte.setView(zone.centre, 13)
  }, [carte, zone, lieux, selection])
  return null
}

// Une seule carte, un repère par restaurant trouvé.
export default function Carte({ zone, lieux, selection, choisir }) {
  return <MapContainer center={[45.435, 4.322]} zoom={13} className="carte">
    <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' />
    <Cadrage zone={zone} lieux={lieux} selection={selection} />
    {lieux.map(lieu => <Marker key={lieu.id} position={lieu.centre} icon={icone}
      alt={lieu.adresse} title={lieu.adresse}>
      <Popup autoPanPaddingTopLeft={[20, 130]} autoPanPaddingBottomRight={[20, selection ? 190 : 92]} maxWidth={222}>
        <p>{lieu.adresse}</p>
        <button className="jaune" onClick={() => choisir(lieu)}>Sélectionner</button>
      </Popup>
    </Marker>)}
  </MapContainer>
}
