import Link from 'next/link'

import { testButtonClass } from './expert-tests'
import ShareButton from './share-button'

const MITRA_AI_URL = 'https://mitra.timbleglance.com'
const MIND_GAME_URL = 'https://forestgreen-scorpion-490773.hostingersite.com/mind-game/'

export default function AITools() {
  return (
    <div className="mb-6 sm:mb-8">
      <h3 className="mb-2 text-center text-[clamp(1.375rem,2vw,2rem)] font-semibold leading-[1.1] tracking-[-0.04em] text-primary ">
        Check your mental health using our AI tool
      </h3>
      {/* Single copy on purpose, so no tool is ever on screen twice. */}
      <div className="group overflow-hidden py-3 [container-type:inline-size]">
        {/* The negative delay starts the row already in view instead of off-screen. */}
        <div className="flex w-max gap-5 animate-marquee-single [--duration:18s] [animation-delay:-7s] group-hover:[animation-play-state:paused]">
          <Link href="/minds-ai" className={testButtonClass}>
            Minds AI
          </Link>
          <a href={MITRA_AI_URL} target="_blank" rel="noopener noreferrer" className={testButtonClass}>
            Mitra AI
          </a>
          <ShareButton
            url={MIND_GAME_URL}
            title="Check your mental health using our AI tool"
            className={testButtonClass}
          />
        </div>
      </div>
    </div>
  )
}
