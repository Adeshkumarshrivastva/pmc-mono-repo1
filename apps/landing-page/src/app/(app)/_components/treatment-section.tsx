import { RichText } from '@payloadcms/richtext-lexical/react'
import type { Home } from '@/payload/types'
import { getURLFromMedia } from '@/payload/utils'
import { Button } from '@/components/ui/button'
import { ChatIcon, MedalRibbonIcon } from '@/components/ui/icons'
import Image from 'next/image'

type TreatmentSectionProps = {
  data: Home['treatmentSection']
}

export default function TreatmentSection({ data }: TreatmentSectionProps) {
  return (
    <section className="w-full bg-accent">
      <div className="px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 section-y">
        <div className="mx-auto max-w-7xl">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 lg:gap-8 xl:gap-10">
            <div className="hidden lg:block">
              <div className="relative mx-auto max-w-sm">
                {getURLFromMedia(data?.premaryImage ?? '') ? (
                  <Image
                    alt="Deep TMS treatment"
                    width={564}
                    height={800}
                    className="h-auto w-full object-contain rounded-xl"
                    src={getURLFromMedia(data?.premaryImage ?? '')}
                  />
                ) : null}
              </div>
            </div>

            <div className="space-y-4">
              <div className="space-y-3">
                <h2 className="section-title text-primary">{data?.title}</h2>
                {data?.description ? (
                  <div className="lg:text-lg">
                    <RichText data={data.description} disableContainer={true} />
                  </div>
                ) : null}
              </div>

              {data?.subTitle ? (
                <h3 className="card-title text-primary">{data.subTitle}</h3>
              ) : null}

              <div className="pt-2 flex flex-col gap-3 sm:flex-row">
                <Button
                  variant="outline"
                  className="w-full sm:w-auto border-primary text-primary bg-white hover:bg-primary hover:text-primary-foreground"
                >
                  Let&apos;s Check
                </Button>
                {data?.action ? (
                  <a href="/contact-us">
                    <Button icon={<ChatIcon />} className="w-full sm:w-auto">
                      {data.action}
                    </Button>
                  </a>
                ) : null}
              </div>

              <div>
                <div className="w-full max-w-sm">
                  <iframe
                    src={data?.videoUrl ?? ''}
                    title="About Deep TMS"
                    className="aspect-video w-full rounded-sm"
                    allowFullScreen
                    loading="lazy"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
