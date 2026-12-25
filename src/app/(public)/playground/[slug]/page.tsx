import {
  CaseStudy,
  detailMetadata,
  type DetailProps,
} from "@/components/case-study";
export async function generateMetadata({ params }: DetailProps) {
  return detailMetadata((await params).slug, true);
}
export default async function Detail({ params }: DetailProps) {
  return <CaseStudy slug={(await params).slug} experiment={true} />;
}
