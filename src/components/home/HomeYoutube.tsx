import { Container } from "@/components/layout/Container";
import { HomeSectionActionLink } from "@/components/home/HomeSectionActionLink";
import { HomeSectionHead } from "@/components/home/HomeSectionHead";
import { YoutubeEmbed } from "@/components/media/YoutubeVideoSection";
import { animateOrder } from "@/lib/animate-style";
import { homeShowcaseIntro } from "@/lib/home-showcase-types";
import { parseYoutubeUrl } from "@/lib/youtube";
import { getFeaturedYoutubeVideo, mediaPageYoutubeVideos } from "@/lib/youtube-videos";

/**
 * 홈 영상 — 왼쪽 대표 영상(재생 가능), 오른쪽 방송 출연·합격 인터뷰 목록(누르면 YouTube 새 창).
 * 목록은 iframe 대신 썸네일만 그려 첫 화면이 가볍다. 한 화면(820px) 안에 들어가게 맞췄다(예전 1,146px).
 */
export function HomeYoutube() {
  const featured = getFeaturedYoutubeVideo();
  const others = mediaPageYoutubeVideos.filter((video) => video.id !== featured.id);

  return (
    <section className="home-youtube relative w-full overflow-hidden py-12 md:py-16 lg:py-8">
      <div className="home-youtube__mesh" aria-hidden />
      <Container className="relative">
        <HomeSectionHead
          dark
          label={homeShowcaseIntro.youtube.label}
          title={homeShowcaseIntro.youtube.title}
          description="사무소 안내 영상, 방송 출연, 법무사 합격 인터뷰를 모았습니다."
          action={<HomeSectionActionLink href="/media" label="더 많은 활동 보기" dark />}
        />

        <div className="mt-6 grid gap-5 lg:grid-cols-12 lg:gap-6">
          <div className="lg:col-span-7" data-animate style={animateOrder(1)}>
            <YoutubeEmbed video={featured} featured variant="dark" />
            <h3 className="mt-3 text-base font-semibold leading-snug text-white md:text-lg">{featured.title}</h3>
            <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-white/70">{featured.description}</p>
          </div>

          <ul className="m-swipe grid content-start gap-3 lg:col-span-5">
            {others.map((video, index) => {
              const parsed = parseYoutubeUrl(video.youtubeUrl);
              if (!parsed) return null;
              return (
                <li key={video.id} data-animate style={animateOrder(index + 2)}>
                  <a
                    href={parsed.watchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="home-video-row spotlight group"
                  >
                    <span className="home-video-row__thumb">
                      {/* YouTube 썸네일(외부 이미지) — next/image 로더는 자체 파일만 다룬다 */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={`https://i.ytimg.com/vi/${parsed.videoId}/mqdefault.jpg`}
                        alt=""
                        width={320}
                        height={180}
                        loading="lazy"
                        decoding="async"
                      />
                      <span className="home-video-row__play" aria-hidden="true">
                        ▶
                      </span>
                    </span>
                    <span className="min-w-0">
                      <span className="home-video-row__title">{video.title}</span>
                      <span className="home-video-row__desc">{video.description}</span>
                      <span className="home-video-row__cta">
                        YouTube에서 보기<span className="sr-only"> (새 창)</span>
                      </span>
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      </Container>
    </section>
  );
}
