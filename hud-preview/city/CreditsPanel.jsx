import './deploy.css'

/* Wajib katon ing game (CC BY 4.0). Sumber: Arctron-assets/CREDITS.md */
const S = 'https://sketchfab.com/3d-models/', MODELS = [
  ['Top Down Scifi Industrial platforms', 'R-LAB (rakshaan)', '86245425f3d0468eb70456528b399f90'],
  ['Sci-Fi Modular Stack Asset Pack', 'OwenEdwards', '7fc4125042e341a3a2aeb50b01b0eb2d'],
  ['Sci-fi Dropship', 'Pascal T. Monette', '709a1916c0cc4cbebe197e7ef26964cb'],
  ['Sci-fi Terminal', 'Tronin Dmitry', '78ac9439b01c45eebf0df2c5d16b04bf'],
]
const L = ({ to, children }) => <a href={to} target="_blank" rel="noreferrer">{children}</a>

export default function CreditsPanel({ onClose }) {
  return <div className="dp"><div className="dp-head"><h2>Credits</h2></div>
    <div className="dp-cred"><h3>City 3D models</h3><ul>{MODELS.map(([t, by, id]) => <li key={id}><L to={S + id}>{t}</L> by {by}</li>)}</ul>
      <p>From Sketchfab, licensed under <L to="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</L>. Changes: fewer triangles, smaller textures, recoloured by the city lighting.</p>
      <h3>Effect textures</h3><p>Particle Pack by <L to="https://kenney.nl">Kenney</L>, CC0.</p></div>
    <div className="dp-foot"><button onClick={onClose}>Back to city</button></div></div>
}
