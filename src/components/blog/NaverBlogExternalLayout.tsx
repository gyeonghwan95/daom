import { PageContainer } from "@/components/layout/PageContainer";
import { Breadcrumb } from "@/components/navigation/Breadcrumb";
import { BreadcrumbJsonLd } from "@/components/seo/BreadcrumbJsonLd";
import { InlineConsultationCTA } from "@/components/consultation/InlineConsultationCTA";
import { RelatedLinks } from "@/components/page/RelatedLinks";
import { formatNaverBlogDate } from "@/lib/naver-blog/format";
import type { NaverBlogPost } from "@/lib/naver-blog/types";
import { getNaverBlogExternalPath } from "@/lib/naver-blog/urls";
import { getBlogPostRelatedLinks } from "@/lib/topic-hubs/blog-links";
import { homeBreadcrumbLabel } from "@/lib/seo/home-breadcrumb-label";

type NaverBlogExternalLayoutProps = {
  post: NaverBlogPost & { postId: string };
};

export function NaverBlogExternalLayout({ post }: NaverBlogExternalLayoutProps) {
  const path = getNaverBlogExternalPath(post.postId);
  const breadcrumbs = [
    { label: "홈", href: "/" },
    { label: "포스팅", href: "/blog" },
    { label: post.title },
  ];

  return (
    <PageContainer>
      <article className="content-stack">
        <Breadcrumb items={breadcrumbs} homeLabel={homeBreadcrumbLabel(path)} />
        <BreadcrumbJsonLd items={breadcrumbs} currentPath={path} />

        <header className="mt-6 border-b border-beige-dark pb-8">
          <span className="inline-block rounded-full bg-beige px-3 py-1 text-sm font-medium text-navy-light">
            네이버 블로그
          </span>
          <h1 className="page-title mt-4">{post.title}</h1>
          <p className="mt-4 text-sm text-navy/70 md:text-base">
            {formatNaverBlogDate(post.pubDate)}
            {post.category ? ` · ${post.category}` : ""}
          </p>
        </header>

        {post.description ? (
          <section
            id="summary"
            className="section-anchor scroll-mt-[calc(var(--header-height)+1rem)] mt-8"
            aria-labelledby="naver-blog-summary-heading"
          >
            <h2 id="naver-blog-summary-heading" className="section-heading">
              글 요약
            </h2>
            <p className="body-text mt-4 text-base leading-relaxed text-navy/85 md:text-lg">
              {post.description}
            </p>
          </section>
        ) : null}

        <div className="mt-10 rounded-xl border border-beige-dark bg-beige/40 p-6 md:p-8">
          <p className="text-sm leading-relaxed text-navy/75 md:text-base">
            이 글은 네이버 블로그에 게시된 콘텐츠입니다. 전체 내용과 이미지는
            네이버 블로그에서 확인하실 수 있습니다.
          </p>
          <a
            href={post.link}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary mt-6 inline-flex min-h-11 items-center justify-center"
          >
            네이버블로그 원문 보기
          </a>
        </div>

        <RelatedLinks
          title="관련 업무 안내"
          links={getBlogPostRelatedLinks(post.title, post.category)}
        />

        <RelatedLinks
          links={[
            { href: "/blog", label: "포스팅 목록" },
            { href: "/contact", label: "상담 신청" },
          ]}
        />

        <InlineConsultationCTA
          pageType="default"
          pageSlug={`blog-external-${post.postId}`}
          title="이 주제로 상담이 필요하신가요?"
          description="블로그 글과 관련된 등기·상속·법인·채무 절차는 사건마다 다릅니다. 다옴법무사사무소 안윤정 법무사가 확인해드리겠습니다."
        />
      </article>
    </PageContainer>
  );
}
