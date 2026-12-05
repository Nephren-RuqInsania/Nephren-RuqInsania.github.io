import Disclosure from '@/components/Disclosure'
import Icon from '@/components/Icon'
import styles from './article.module.css'

function OutlineLink({ heading }) {
  return (
    <a className="outline-link" href={`#${heading.id}`}>
      <Icon name={heading.depth === 2 ? 'arrow-right' : 'turn-right'} className="mt-0.5 text-blog-link" />
      <span className="min-w-0">{heading.title}</span>
    </a>
  )
}

function OutlineList({ sections, nested = false }) {
  return (
    <ul className={nested ? 'ms-2 space-y-0.5 border-s border-blog-link/35 ps-1' : 'space-y-1.5 text-sm leading-5'}>
      {sections.map((heading) => (
        <li key={heading.id} className={heading.depth === 2 ? 'font-semibold text-blog-heading' : 'font-normal text-blog-muted'}>
          <OutlineLink heading={heading} />
          {heading.children.length > 0 && <OutlineList sections={heading.children} nested />}
        </li>
      ))}
    </ul>
  )
}

function OutlineNavigation({ sections, className }) {
  return (
    <nav className={className} aria-label="本页目录">
      <OutlineList sections={sections} />
    </nav>
  )
}

export function SideArticleOutline({ sections }) {
  return (
    <aside className={styles.sideOutline}>
      <div className={styles.outlineHeading}>
        <span className={styles.outlineMark}><Icon name="list" /></span>
      </div>
      <OutlineNavigation sections={sections} className={`scroll-pane ${styles.outlineScroll}`} />
    </aside>
  )
}

export function MobileArticleOutline({ sections }) {
  return (
    <Disclosure label="本页目录" name="site-panel" className={styles.mobileOutline}
      summaryClassName="shadow-md">
      <OutlineNavigation sections={sections} className={`surface-panel nav-panel popup-panel scroll-pane ${styles.mobileOutlinePanel}`} />
    </Disclosure>
  )
}
