import { Link, useLocation } from 'react-router-dom';import PageHeader from '../components/PageHeader';
export default function ComingNext({title}){const {pathname}=useLocation();return <><PageHeader eyebrow="Next module" title={title}/>
 <main className="container section"><div className="state"><p>This module (<code>{pathname}</code>) is scheduled for the next build step.</p><Link className="btn btn-primary" to="/explore">Back to Explore</Link></div></main></>;}
