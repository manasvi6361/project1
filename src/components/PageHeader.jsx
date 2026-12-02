export default function PageHeader({eyebrow,title,subtitle}){return <div className="page-header"><div className="container reveal">
 {eyebrow&&<span className="eyebrow">{eyebrow}</span>}<h1>{title}</h1>{subtitle&&<p className="lead">{subtitle}</p>}<div className="divider left" aria-hidden="true">◆</div></div></div>;}
