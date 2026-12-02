import { Link } from 'react-router-dom';import { MapPin } from 'lucide-react';import SmartImage from './SmartImage';
export default function DestinationCard({d}){return <article className="card interactive">
 <div className="media-wrap"><SmartImage className="card-media" src={d.image} alt={`${d.name}, ${d.city}`}/></div>
 <div className="card-body"><span className="chip emerald">{d.category}</span><span className="chip">{d.region}</span>
  <h3>{d.name}</h3><p style={{color:'var(--ink-muted)',display:'flex',gap:'.3rem',alignItems:'center',fontSize:'.9rem'}}><MapPin size={14} color="var(--gold-700)"/>{d.city}, {d.state}</p>
  <p>{d.summary}</p><Link className="btn btn-ghost" to={`/landmark/${d.id}`}>Explore</Link></div>
 {d.attribution&&<div className="attribution">{d.attribution}</div>}</article>;}
