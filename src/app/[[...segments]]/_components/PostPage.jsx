import Link from 'next/link'
import Icon from '@/components/Icon'
import MarkdownBody from '@/components/MarkdownBody'
import { getArticleHeadings, nestArticleHeadings } from '@/lib/post'
import { MobileArticleOutline, SideArticleOutline } from './ArticleOutline'
import styles from './article.module.css'

export default function PostPage({ column, post, recommendedTheme }) {
  const sections = nestArticleHeadings(getArticleHeadings(post.content))
  const hasOutline = sections.length > 0
  const hasContact = post.contactUs.length > 0

  return (
    <div className={hasOutline ? 'page-frame page-frame-with-outline' : 'page-frame'} data-recommended-theme={recommendedTheme}>
      <article className="min-w-0">
        <header className={`page-heading ${styles.header}`}>
          <Link className={`ui-control max-w-full justify-self-start justify-start text-blog-link ${hasOutline ? styles.columnLinkWithOutline : ''}`}
            href={`/${column.slug}/`}>
            <Icon name="arrow-left" />
            <span className="min-w-0 wrap-anywhere">{column.title}</span>
          </Link>
          <h1 className="page-title">{post.title}</h1>
          {(post.author || post.date || hasContact) && (
            <dl className={styles.metadata}>
              {post.author && (
                <>
                  <dt>作者</dt>
                  <dd>{post.author}</dd>
                </>
              )}
              {post.date && (
                <>
                  <dt>发布日期</dt>
                  <dd><time dateTime={post.date}>{post.date}</time></dd>
                </>
              )}
              {hasContact && (
                <>
                  <dt>联系方式</dt>
                  <dd>
                    {post.contactUs.map(({ text, href, title }, index) => (
                      href ? <a key={index} className="text-blog-link underline underline-offset-4" href={href} title={title}>{text}</a> : text
                    ))}
                  </dd>
                </>
              )}
            </dl>
          )}
          {post.summary && (
            <p className="leading-relaxed text-blog-muted wrap-anywhere sm:text-lg">{post.summary}</p>
          )}
        </header>
        {hasOutline && <MobileArticleOutline sections={sections} />}
        <MarkdownBody className={styles.body} post={post}>{post.content}</MarkdownBody>
      </article>
      {hasOutline && <SideArticleOutline sections={sections} />}
    </div>
  )
}
