import Link from 'next/link'
import AppearanceSettings from './AppearanceSettings'
import BlogDirectory from './BlogDirectory'
import Disclosure from './Disclosure'
import Icon from './Icon'

export default function SiteHeader({ title, columns }) {
  return (
    <header className="site-header">
      <div className="site-header-inner">
        <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
          <Disclosure label="目录" icon="list" iconOnly name="site-panel" className="shrink-0 xl:hidden" summaryClassName="header-trigger">
            <BlogDirectory columns={columns} className="blog-sidebar surface-panel nav-panel popup-panel popup-panel-start scroll-pane" />
          </Disclosure>
          <Link href="/" className="site-brand">
            <span className="site-brand-mark"><Icon name="book" /></span>
            <span className="truncate">{title}</span>
          </Link>
        </div>
        <a className="ui-control header-trigger shrink-0" href="https://github.com/Nephren-RuqInsania/Nephren-RuqInsania.github.io"
          aria-label="GitHub 仓库" title="GitHub 仓库">
          <Icon name="github" />
        </a>
        <Disclosure label="外观" icon="palette" iconOnly name="site-panel" className="shrink-0" summaryClassName="header-trigger">
          <AppearanceSettings className="surface-panel popup-panel scroll-pane" />
        </Disclosure>
      </div>
    </header>
  )
}
