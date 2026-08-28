"use client";

import { ArrowLeft, Home, Waves } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { OceanGlassCard, OceanReveal } from "@/components/ocean";
import { Button } from "@/components/ui";

import styles from "./not-found-page.module.css";

export default function NotFound() {
    const router = useRouter();

    return (
        <main className={styles.page} data-ocean-page="not-found">
            <OceanReveal disabled className={styles.reveal}>
                <OceanGlassCard as="section" variant="hero" className={styles.surface} aria-labelledby="not-found-title">
                    <div className={styles.icon} aria-hidden="true">
                        <Waves className="size-6" />
                    </div>
                    <p className={styles.eyebrow}>OCEANWAY · 404</p>
                    <h1 id="not-found-title" className={styles.title}>
                        页面不存在
                    </h1>
                    <p className={styles.description}>这个地址没有对应的页面，可能已经移动或被合并到其他入口。</p>
                    <div className={styles.actions}>
                        <Link href="/" className={styles.primaryLink}>
                            <Home className="size-4" aria-hidden="true" />
                            返回首页
                        </Link>
                        <Button variant="secondary" leadingIcon={<ArrowLeft aria-hidden="true" />} onClick={() => router.back()}>
                            返回上一页
                        </Button>
                    </div>
                </OceanGlassCard>
            </OceanReveal>
        </main>
    );
}
