import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Code2, Scale, ShieldCheck } from "lucide-react";

const upstreamCommit = "4de8360f46b3b8e9a76649ec68b6ae3d028345ac";
const upstreamSource = `https://github.com/csyqlz/VOZEB-PRO/tree/${upstreamCommit}`;
const correspondingSource = process.env.NEXT_PUBLIC_SOURCE_CODE_URL?.trim() || upstreamSource;

export const metadata: Metadata = {
    title: "开源与源码",
    description: "OceanWay Studio 的 AGPL-3.0 许可证、VOZEB-PRO 上游来源与对应源码入口。",
};

export default function OpenSourcePage() {
    return (
        <main className="app-scroll-page bg-[#f7f8fa] text-zinc-800 dark:bg-[#0f1114] dark:text-zinc-200">
            <div className="mx-auto w-full max-w-5xl px-4 py-5 sm:px-8 sm:py-8">
                <Link
                    href="/"
                    className="inline-flex h-9 items-center gap-2 rounded-full border border-zinc-200 bg-white px-3.5 text-sm font-medium text-zinc-700 transition hover:border-blue-300 hover:text-blue-700 dark:border-white/10 dark:bg-white/5 dark:text-zinc-200 dark:hover:border-blue-500/50 dark:hover:text-blue-200"
                >
                    <ArrowLeft className="size-4" /> 返回首页
                </Link>

                <article className="mt-5 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-[0_18px_50px_rgba(15,23,42,.08)] dark:border-white/10 dark:bg-[#15181c] dark:shadow-black/30">
                    <header className="bg-[#101211] px-5 py-8 text-white sm:px-9 sm:py-10">
                        <div className="inline-flex items-center gap-2 text-sm font-medium text-blue-200">
                            <Code2 className="size-4" /> 开源版本说明
                        </div>
                        <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">开源与对应源码</h1>
                        <p className="mt-4 max-w-3xl text-sm leading-7 text-zinc-300 sm:text-base">OceanWay Studio 直接基于 VOZEB-PRO v0.0.6 修改，继续采用 GNU Affero General Public License v3.0。</p>
                    </header>

                    <div className="grid gap-3 p-4 sm:grid-cols-3 sm:p-6">
                        <Notice icon={<Scale />} title="许可证" body="保留 AGPL-3.0、上游版权声明与第三方许可证清单。" />
                        <Notice icon={<Code2 />} title="对应源码" body="网络部署时，本入口必须指向当前运行修改版本的完整对应源码。" />
                        <Notice icon={<ShieldCheck />} title="无担保" body="本软件按许可证原样提供，不附带适销性或特定用途担保。" />
                    </div>

                    <div className="space-y-4 border-t border-zinc-200 px-5 py-6 text-sm leading-7 text-zinc-600 sm:px-9 dark:border-white/10 dark:text-zinc-400">
                        <SourceLink label="当前对应源码" href={correspondingSource} />
                        <SourceLink label="固定上游源码" href={upstreamSource} />
                        <SourceLink label="AGPL-3.0 许可证" href="https://github.com/csyqlz/VOZEB-PRO/blob/4de8360f46b3b8e9a76649ec68b6ae3d028345ac/LICENSE" />
                        <SourceLink label="第三方许可证" href="https://github.com/csyqlz/VOZEB-PRO/blob/4de8360f46b3b8e9a76649ec68b6ae3d028345ac/THIRD_PARTY_LICENSES.md" />
                        <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-6 text-amber-800 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-200">
                            部署前必须把 <code>NEXT_PUBLIC_SOURCE_CODE_URL</code> 设置为该部署版本的公开源码地址；只链接原 VOZEB-PRO 上游不能替代修改版对应源码。
                        </p>
                    </div>
                </article>
            </div>
        </main>
    );
}

function Notice({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
    return (
        <section className="rounded-lg border border-zinc-200 bg-zinc-50 p-4 dark:border-white/10 dark:bg-white/[0.035]">
            <span className="text-blue-600 [&>svg]:size-5 dark:text-blue-300">{icon}</span>
            <h2 className="mt-3 text-sm font-semibold text-zinc-950 dark:text-white">{title}</h2>
            <p className="mt-1.5 text-xs leading-5 text-zinc-600 dark:text-zinc-400">{body}</p>
        </section>
    );
}

function SourceLink({ label, href }: { label: string; href: string }) {
    return (
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <span className="font-medium text-zinc-900 dark:text-zinc-100">{label}</span>
            <a href={href} target="_blank" rel="noreferrer" className="inline-flex min-w-0 items-center gap-1.5 break-all text-blue-600 hover:underline dark:text-blue-300">
                {href}
                <ArrowUpRight className="size-3.5 shrink-0" />
            </a>
        </div>
    );
}
