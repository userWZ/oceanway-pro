import { getAuthSettings, type AuthSettings, type LogicalModelCapability, type LogicalModelCapabilityProfile } from "@/lib/auth/store";
import { pointAmountDecimalText } from "@/lib/auth/store-normalizers";
import { resolveConfiguredModelPointCost } from "@/lib/model-point-cost";
import { resolveLogicalModel } from "@/lib/server/logical-model-router";
import type { DeveloperModelCapability, DeveloperModelPage, DeveloperPublicModel } from "@/integrations/oceanway/developer-contracts";

type ListDeveloperModelsInput = {
    capability?: DeveloperModelCapability;
    limit: number;
    offset: number;
};

export async function listDeveloperModels(input: ListDeveloperModelsInput): Promise<DeveloperModelPage> {
    const settings = await getAuthSettings();
    const models = settings.logicalModels
        .filter((model) => model.enabled && resolveLogicalModel(settings, model.capability, model.id))
        .map((model) => publicModel(settings, model))
        .filter((model) => !input.capability || model.capabilities.includes(input.capability));
    return {
        data: models.slice(input.offset, input.offset + input.limit),
        page: { limit: input.limit, offset: input.offset, total: models.length },
    };
}

function publicModel(settings: AuthSettings, model: AuthSettings["logicalModels"][number]): DeveloperPublicModel {
    const resolved = resolveLogicalModel(settings, model.capability, model.id);
    const points = resolveConfiguredModelPointCost(settings.modelPointCosts, model.id, settings.logicalModels);
    return {
        id: model.id,
        public_name: model.id,
        display_name: model.name || model.id,
        provider_family: "OceanWay",
        capabilities: publicCapabilities(model.capability, resolved?.capabilityProfile),
        status: "available",
        parameter_schema: publicParameters(resolved?.capabilityProfile),
        pricing_summary: `${pointAmountDecimalText(points)} 积分/次，最终消耗以提交前确认和实际结算为准`,
        points_per_request: pointAmountDecimalText(points),
    };
}

function publicCapabilities(capability: LogicalModelCapability, profile?: LogicalModelCapabilityProfile): DeveloperModelCapability[] {
    if (capability === "text") return ["chat", "responses"];
    if (capability === "image") return profile?.supportsReferenceImage === false ? ["image_generation"] : ["image_generation", "image_edit"];
    if (capability === "video") return ["video_generation", "video_poll"];
    return ["audio_generation"];
}

function publicParameters(profile?: LogicalModelCapabilityProfile) {
    if (!profile) return {};
    return Object.fromEntries(
        Object.entries({
            supports_reference_image: profile.supportsReferenceImage,
            supports_reference_video: profile.supportsReferenceVideo,
            supports_reference_audio: profile.supportsReferenceAudio,
            max_reference_images: profile.maxReferenceImages,
            aspect_ratios: profile.aspectRatios,
            min_duration_seconds: profile.minDurationSeconds,
            max_duration_seconds: profile.maxDurationSeconds,
            max_batch_size: profile.maxBatchSize,
        }).filter(([, value]) => value !== undefined),
    );
}
