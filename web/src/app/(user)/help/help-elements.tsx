import { ArrowDown, ArrowRight, Check, Lightbulb, Plus } from "lucide-react";

import type { HelpArticle } from "./help-content";
import styles from "./help-page.module.css";

export function HelpFlow({ steps }: { steps: HelpArticle["flow"] }) {
    return (
        <ol className={styles.flow} aria-label="操作流程">
            {steps.map((step, index) => (
                <li key={step.title} className={styles.flowItem}>
                    <div className={styles.flowCard}>
                        <div className={styles.flowCardHeader}>
                            <span className={styles.flowNumber}>{index + 1}</span>
                            <h3 className={styles.flowTitle}>{step.title}</h3>
                        </div>
                        <p className={styles.flowDetail}>{step.detail}</p>
                    </div>
                    {index < steps.length - 1 ? (
                        <span className={styles.flowArrow} aria-hidden="true">
                            <ArrowDown className="size-4 lg:hidden" />
                            <ArrowRight className="hidden size-4 lg:block" />
                        </span>
                    ) : null}
                </li>
            ))}
        </ol>
    );
}

export function HelpGuideSteps({ steps }: { steps: HelpArticle["steps"] }) {
    return (
        <ol className={styles.guideList}>
            {steps.map((step, index) => (
                <li key={step.title} className={styles.guideItem}>
                    <span className={styles.guideNumber}>{String(index + 1).padStart(2, "0")}</span>
                    <div className={styles.guideCopy}>
                        <h3 className={styles.guideTitle}>{step.title}</h3>
                        <p className={styles.guideDescription}>{step.description}</p>
                        <ul className={styles.checklist}>
                            {step.checklist.map((item) => (
                                <li key={item} className={styles.checkItem}>
                                    <Check className={styles.checkIcon} aria-hidden="true" />
                                    <span>{item}</span>
                                </li>
                            ))}
                        </ul>
                        {step.tip ? (
                            <div className={styles.tip}>
                                <Lightbulb className={styles.tipIcon} aria-hidden="true" />
                                <span>{step.tip}</span>
                            </div>
                        ) : null}
                    </div>
                </li>
            ))}
        </ol>
    );
}

export function HelpFaqList({ faqs }: { faqs: HelpArticle["faqs"] }) {
    return (
        <div className={styles.faqList}>
            {faqs.map((faq) => (
                <details key={faq.question} className={styles.faqItem}>
                    <summary className={styles.faqQuestion}>
                        <span>{faq.question}</span>
                        <span className={styles.faqToggle} aria-hidden="true">
                            <Plus className="size-4" />
                        </span>
                    </summary>
                    <p className={styles.faqAnswer}>{faq.answer}</p>
                </details>
            ))}
        </div>
    );
}
