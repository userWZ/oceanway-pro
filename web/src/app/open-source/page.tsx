import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Code2, Scale, ShieldCheck } from "lucide-react";

import { OceanGlassCard, OceanReveal, OceanStatusCluster } from "@/components/ocean";

import styles from "../public-info-page.module.css";

const upstreamCommit = "4de8360f46b3b8e9a76649ec68b6ae3d028345ac";
const upstreamSource = `https://github.com/csyqlz/VOZEB-PRO/tree/${upstreamCommit}`;
const correspondingSource = process.env.NEXT_PUBLIC_SOURCE_CODE_URL?.trim() || upstreamSource;

export const metadata: Metadata = {
    title: "开源与源码",
    description: "OceanWay Studio 的 AGPL-3.0 许可证、VOZEB-PRO 上游来源与对应源码入口。",
};

export default function OpenSourcePage() {
    return (
        <main className={`${styles.page} app-scroll-page`} data-ocean-page="open-source">
            <div className={styles.container}>
                <Link href="/" className={styles.backLink}>
                    <ArrowLeft className="size-4" aria-hidden="true" /> 返回首页
                </Link>

                <OceanReveal className={styles.reveal} disabled>
                    <OceanGlassCard as="section" role="article" variant="hero" className={`${styles.surface} ${styles.hero}`} aria-labelledby="open-source-title">
                        <div className={styles.heroHeader}>
                            <div className={styles.heroCopy}>
                                <div className={styles.eyebrow}>
                                    <span className={styles.eyebrowIcon} aria-hidden="true">
                                        <Code2 className="size-4" />
                                    </span>
                                    <span>开源版本说明</span>
                                </div>
                                <h1 id="open-source-title" className={styles.title}>
                                    开源与对应源码
                                </h1>
                                <p className={styles.description}>OceanWay Studio 直接基于 VOZEB-PRO v0.0.6 修改，继续采用 GNU Affero General Public License v3.0。</p>
                            </div>
                            <OceanStatusCluster className={styles.status} label="开源状态" items={[{ id: "license", label: "许可证", detail: "AGPL-3.0", tone: "success", icon: <Scale className="size-4" /> }]} />
                        </div>

                        <div className={styles.highlights}>
                            <Notice icon={<Scale />} title="许可证" body="保留 AGPL-3.0、上游版权声明与第三方许可证清单。" />
                            <Notice icon={<Code2 />} title="对应源码" body="网络部署时，本入口必须指向当前运行修改版本的完整对应源码。" />
                            <Notice icon={<ShieldCheck />} title="无担保" body="本软件按许可证原样提供，不附带适销性或特定用途担保。" />
                        </div>

                        <div className={styles.sourceList}>
                            <SourceLink label="当前对应源码" href={correspondingSource} />
                            <SourceLink label="固定上游源码" href={upstreamSource} />
                            <SourceLink label="AGPL-3.0 许可证" href="https://github.com/csyqlz/VOZEB-PRO/blob/4de8360f46b3b8e9a76649ec68b6ae3d028345ac/LICENSE" />
                            <SourceLink label="第三方许可证" href="https://github.com/csyqlz/VOZEB-PRO/blob/4de8360f46b3b8e9a76649ec68b6ae3d028345ac/THIRD_PARTY_LICENSES.md" />
                        </div>
                        <p className={styles.notice}>
                            部署前必须把 <code>NEXT_PUBLIC_SOURCE_CODE_URL</code> 设置为该部署版本的公开源码地址；只链接原 VOZEB-PRO 上游不能替代修改版对应源码。
                        </p>
                    </OceanGlassCard>
                </OceanReveal>
            </div>
        </main>
    );
}

function Notice({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
    return (
        <section className={styles.highlight}>
            <span className={styles.highlightIcon}>{icon}</span>
            <h2 className={styles.highlightTitle}>{title}</h2>
            <p className={styles.highlightBody}>{body}</p>
        </section>
    );
}

function SourceLink({ label, href }: { label: string; href: string }) {
    return (
        <div className={styles.sourceRow}>
            <span className={styles.sourceLabel}>{label}</span>
            <a href={href} target="_blank" rel="noreferrer" className={styles.sourceLink}>
                {href}
                <ArrowUpRight className="size-3.5 shrink-0" aria-hidden="true" />
            </a>
        </div>
    );
}
