import { Children, cloneElement, isValidElement, type ReactNode } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

const PLACEHOLDER_REGEX = /(\[직접 보완[^\]]*\])/g

function highlightDirectFill(node: ReactNode): ReactNode {
  if (typeof node === 'string') {
    const parts = node.split(PLACEHOLDER_REGEX)
    if (parts.length === 1) return node
    return parts.map((part, idx) =>
      PLACEHOLDER_REGEX.test(part) ? (
        <span
          key={idx}
          className="mx-0.5 inline-block rounded-md border border-amber-400/50 bg-amber-100 px-1.5 py-0.5 text-xs font-medium text-amber-800 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-300"
        >
          {part}
        </span>
      ) : (
        part
      ),
    )
  }

  if (Array.isArray(node)) {
    return Children.map(node, (child) => highlightDirectFill(child))
  }

  if (isValidElement<{ children?: ReactNode }>(node) && node.props.children) {
    return cloneElement(node, {
      children: highlightDirectFill(node.props.children),
    })
  }

  return node
}

interface MarkdownMessageProps {
  content: string
}

export function MarkdownMessage({ content }: MarkdownMessageProps) {
  return (
    <div className="space-y-2.5 text-sm leading-relaxed text-slate-800 dark:text-slate-100">
      <ReactMarkdown
        remarkPlugins={[[remarkGfm, { singleTilde: false }]]}
        components={{
          h1: ({ children }) => (
            <h3 className="mt-3 mb-1.5 text-base font-bold text-slate-900 first:mt-0 dark:text-white">
              {highlightDirectFill(children)}
            </h3>
          ),
          h2: ({ children }) => (
            <h4 className="mt-3 mb-1.5 text-sm font-bold text-slate-900 first:mt-0 dark:text-white">
              {highlightDirectFill(children)}
            </h4>
          ),
          h3: ({ children }) => (
            <h5 className="mt-2.5 mb-1 text-sm font-semibold text-indigo-600 first:mt-0 dark:text-indigo-300">
              {highlightDirectFill(children)}
            </h5>
          ),
          p: ({ children }) => (
            <p className="leading-relaxed text-slate-700 dark:text-slate-200">
              {highlightDirectFill(children)}
            </p>
          ),
          strong: ({ children }) => (
            <strong className="font-semibold text-slate-900 dark:text-white">
              {highlightDirectFill(children)}
            </strong>
          ),
          ul: ({ children }) => (
            <ul className="list-disc space-y-1.5 pl-5 text-slate-700 dark:text-slate-200">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal space-y-2 pl-5 text-slate-700 dark:text-slate-200">
              {children}
            </ol>
          ),
          li: ({ children }) => <li className="leading-relaxed">{highlightDirectFill(children)}</li>,
          blockquote: ({ children }) => (
            <blockquote className="border-l-2 border-indigo-500/60 bg-slate-100 py-1.5 pr-3 pl-3 text-slate-700 dark:bg-slate-900/70 dark:text-slate-300">
              {highlightDirectFill(children)}
            </blockquote>
          ),
          code: ({ className, children }) => {
            const isBlock = Boolean(className)
            if (isBlock) {
              return (
                <code className="block overflow-x-auto rounded-lg border border-slate-200 bg-slate-100 p-3 font-mono text-xs text-indigo-700 dark:border-slate-800 dark:bg-slate-900 dark:text-indigo-200">
                  {children}
                </code>
              )
            }
            return (
              <code className="rounded bg-slate-200/80 px-1.5 py-0.5 font-mono text-xs text-indigo-700 dark:bg-slate-800/90 dark:text-indigo-200">
                {children}
              </code>
            )
          },
          pre: ({ children }) => <pre className="my-2 overflow-x-auto">{children}</pre>,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  )
}
