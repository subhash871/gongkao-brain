import type { Metadata } from "next";
import { PostCompass } from "@/components/posts/PostCompass";

export const metadata: Metadata = {
  title: "智能选岗罗盘",
  description: "基于个人报考条件与真实估分，智能定级冲稳保并同步进面目标线。",
};

export default function PostsPage() {
  return <PostCompass />;
}
