import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { CircleArrowRightIcon } from '@/components/ui/icons'
import type { Blog } from '@/payload/types'
import { getURLFromMedia } from '@/payload/utils'
import Image from 'next/image'

type BlogCardProps = {
  blog: Blog
}

export default function BlogCard({ blog }: BlogCardProps) {
  return (
    <Link href={`/blogs/${blog.slug}`} className="block">
      <article className="relative flex flex-col w-full max-w-sm mx-auto sm:max-w-none sm:mx-0 transition-transform duration-300 hover:-translate-y-1">
        <div className="relative aspect-video w-full overflow-hidden rounded-2xl">
          {blog?.image && (
            <Image src={getURLFromMedia(blog.image)} alt={blog?.title || 'Positive Mind Care blog'} fill className="object-cover" />
          )}
        </div>

        <div className="bg-card rounded-3xl p-7 -mt-10 mx-3 sm:mx-4 shadow-lg lg:absolute lg:left-3 lg:-right-6 lg:-bottom-16 lg:max-w-none lg:min-h-[160px] lg:flex lg:flex-col lg:justify-between z-10">
          <h2 className="section-title text-primary-foreground mb-4 lg:line-clamp-2 max-w-[270px]">
            {blog.title}
          </h2>

          <div className="flex items-center justify-between gap-2 lg:mt-auto">
            <div className="flex-1 min-w-0">
              <div className="text-base text-primary-foreground mb-1" style={{ fontFamily: 'Mulish, sans-serif' }}>
                {blog.author}
              </div>
              <div className="text-xs text-primary-foreground/80">
                {new Date(blog.publishedAt).toLocaleDateString('en-IN', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </div>
            </div>

            <Button
              icon={<CircleArrowRightIcon className="w-5 h-5 sm:w-7 sm:h-7" />}
              className="bg-transparent hover:bg-transparent p-2 shrink-0"
            />
          </div>
        </div>
      </article>
    </Link>
  )
}
