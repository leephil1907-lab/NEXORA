"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import {
  AlertTriangle, ArrowUpRight, Camera, Check, ChevronDown, Copy, Cpu, Film,
  Gauge, Image as ImageIcon, Layers, LayoutGrid, Library, LoaderCircle, LogOut, MessageSquare, Plus, ShieldAlert,
  ShieldCheck, Sparkles, Timer, Trash2, UploadCloud, Volume2, WandSparkles, X, Zap
} from "lucide-react";
import { createClient } from "@/lib/supabase/browser";
import { LORA_PRESETS, MAX_LORAS, type LoraRef } from "@/lib/lora";
import { PROMPT_EXAMPLES } from "@/lib/tools/prompts";
import { Logo } from "@/components/ui/logo";
import {
  AdminPanel, ConfigScreen, CreditsPanel, JobView, LibraryGrid, LibraryTabs,
  SensitiveGate, SignedOutScreen, type LibraryFilter
} from "@/components/studio/panels";
import { ModerationPanel } from "@/components/studio/moderation";
import type { AdminUser, AppConfig, CatalogModelPublic, Job } from "@/lib/generations/types";
import type { GenerationSettingsSnapshot } from "@/lib/generations/types";
import type { ToolEntry } from "@/lib/tools/registry";
import { cn } from "@/lib/utils";

const ASPECTS = ["16:9", "9:16", "1:1", "4:3", "3:4", "21:9"];
const CAMERAS = [
  { id: "static", label: "Static" },
  { id: "pan-left", label: "Pan left" },
  { id: "pan-right", label: "Pan right" },
  { id: "tilt-up", label: "Tilt up" },
  { id: "tilt-down", label: "Tilt down" },
  { id: "dolly-in", label: "Dolly in" },
  { id: "dolly-out", label: "Dolly out" },
  { id: "orbit-left", label: "Orbit left" },
  { id: "orbit-right", label: "Orbit right" },
  { id: "handheld", label: "Handheld" },
];

const PRESETS = [
  "A cinematic editorial portrait at golden hour, soft directional light, 85mm lens, shallow depth of field, rich skin texture, natural grain.",
  "A slow aerial push over a rain-soaked neon city at blue hour, reflections on wet asphalt, volumetric fog, anamorphic flares.",
  "A product macro on black glass: brushed metal, single hard key light, subtle rim highlight, ultra-detailed surface texture.",
];

const defaultConfig: AppConfig = {
  authEnabled: true,
  generationEnabled: false,
  assistantEnabled: false,
  sensitiveEnabled: false,
  imageCreditCost: 1,
  videoCreditCost: 10,
  maxUploadMb: 20,
  models: [],
};

export function Workspace({ view = "create", tool }: { view?: "create" | "library" | "credits" | "admin"; tool?: ToolEntry }) {
  const searchParams = useSearchParams();
  const initialPrompt = (searchParams.get("prompt") ?? tool?.promptTemplate ?? "").slice(0, 2500);
  const requestedKind = tool?.kind ?? (searchParams.get("kind") === "video" ? "video" : "image");
  const referencePath = searchParams.get("referenceAssetPath") ?? "";

  const supabase = useMemo(() => {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return null;
    try {
      return createClient();
    } catch {
      return null;
    }
  }, []);

  const [ready, setReady] = useState(false);
  const [ageVerified, setAgeVerified] = useState(false);
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [ageBusy, setAgeBusy] = useState(false);
  const [ageError, setAgeError] = useState("");
  const [user, setUser] = useState<User | null>(null);
  const [config, setConfig] = useState<AppConfig>(defaultConfig);
  const [credits, setCredits] = useState<number | null>(null);
  const [role, setRole] = useState<"customer" | "admin">("customer");
  const [jobs, setJobs] = useState<Job[]>([]);
  const [activeJob, setActiveJob] = useState<Job | null>(null);
  const [libraryFilter, setLibraryFilter] = useState<LibraryFilter>("all");

  // Compose state
  const [kind, setKind] = useState<"image" | "video">(tool?.kind ?? (searchParams.get("kind") === "video" ? "video" : "image"));
  const [prompt, setPrompt] = useState(initialPrompt);
  const [modelId, setModelId] = useState("");
  const [loras, setLoras] = useState<LoraRef[]>([]);
  const [loraPickerOpen, setLoraPickerOpen] = useState(false);
  const [loraUrl, setLoraUrl] = useState("");
  const [consentAuth, setConsentAuth] = useState(false);
  const [consentNoMinors, setConsentNoMinors] = useState(false);
  const [duration, setDuration] = useState(5);
  const [audio, setAudio] = useState(true);
  const [resolution, setResolution] = useState("480p");
  const [aspect, setAspect] = useState("16:9");
  const [mode] = useState<"standard">("standard");
  const [camera, setCamera] = useState("static");
  const [sensitive, setSensitive] = useState(false);
  const [nsfwLoraStrength, setNsfwLoraStrength] = useState(1);
  const [nsfwSteps, setNsfwSteps] = useState(30);
  const [nsfwSeed, setNsfwSeed] = useState(-1);
  const [sensitiveConsent, setSensitiveConsent] = useState(false);
  const [gateOpen, setGateOpen] = useState(false);
  const [presetOpen, setPresetOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const [referenceFile, setReferenceFile] = useState<File | null>(null);
  const [multiReferenceFiles, setMultiReferenceFiles] = useState<File[]>([]);
  const [multiReferencePreviews, setMultiReferencePreviews] = useState<string[]>([]);
  const [selectedReferenceAssetPath, setSelectedReferenceAssetPath] = useState<string | null>(null);
  const [referencePreview, setReferencePreview] = useState<string | null>(null);
  const [endEnabled, setEndEnabled] = useState(false);
  const [inputSlot, setInputSlot] = useState<"start" | "end">("start");
  const [endFile, setEndFile] = useState<File | null>(null);
  const [endPreview, setEndPreview] = useState<string | null>(null);

  const [busy, setBusy] = useState(false);
  const [assistBusy, setAssistBusy] = useState(false);
  const [message, setMessage] = useState<{ type: "info" | "error"; text: string } | null>(null);
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([]);
  const [adminBusy, setAdminBusy] = useState(false);
  const [adminMessage, setAdminMessage] = useState("");

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const endInputRef = useRef<HTMLInputElement | null>(null);
  const multiReferenceInputRef = useRef<HTMLInputElement | null>(null);
  const historyPollBusyRef = useRef(false);

  useEffect(() => {
    setKind(requestedKind);
    setPrompt(initialPrompt);
    setModelId("");
    setReferenceFile(null);
    setMultiReferenceFiles([]);
    setMultiReferencePreviews([]);
    setSelectedReferenceAssetPath(null);
    setReferencePreview(null);
    setEndEnabled(false);
    setEndFile(null);
    setEndPreview(null);
    setActiveJob(null);
    setMessage(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (endInputRef.current) endInputRef.current.value = "";
    if (multiReferenceInputRef.current) multiReferenceInputRef.current.value = "";
  }, [tool?.slug, requestedKind, initialPrompt, referencePath]);

  useEffect(() => {
    return () => {
      if (referencePreview) URL.revokeObjectURL(referencePreview);
    };
  }, [referencePreview]);
  useEffect(() => {
    return () => {
      if (endPreview) URL.revokeObjectURL(endPreview);
    };
  }, [endPreview]);
  useEffect(() => {
    return () => multiReferencePreviews.forEach((url) => URL.revokeObjectURL(url));
  }, [multiReferencePreviews]);

  function selectMultiReferenceFiles(files: FileList | null) {
    if (!files?.length) return;
    const multiEditModel = modelsForKind.find((model) => model.id === "qwen-image-2.1-pro-edit");
    if (!multiEditModel) {
      setMessage({ type: "error", text: "Qwen Image 2.1 Pro is not configured on this deployment yet." });
      return;
    }
    const selected = Array.from(files);
    if (selected.length > 10) {
      setMessage({ type: "error", text: "Qwen Image 2.1 Pro accepts up to 10 reference images per generation." });
      return;
    }
    const invalid = selected.find((file) => !["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > Math.min(config.maxUploadMb, 10) * 1024 * 1024);
    if (invalid) {
      setMessage({ type: "error", text: !["image/jpeg", "image/png", "image/webp"].includes(invalid.type) ? "Use JPEG, PNG, or WebP reference images." : `${invalid.name} exceeds the ${config.maxUploadMb}MB upload limit.` });
      return;
    }
    multiReferencePreviews.forEach((url) => URL.revokeObjectURL(url));
    setMultiReferenceFiles(selected);
    setMultiReferencePreviews(selected.map((file) => URL.createObjectURL(file)));
    setReferenceFile(null);
    setSelectedReferenceAssetPath(null);
    setModelId(multiEditModel.id);
    setMessage({ type: "info", text: `${selected.length} reference image${selected.length === 1 ? "" : "s"} ready for Qwen Image 2.1 Pro.` });
  }

  function clearMultiReferences() {
    multiReferencePreviews.forEach((url) => URL.revokeObjectURL(url));
    setMultiReferenceFiles([]);
    setMultiReferencePreviews([]);
    if (multiReferenceInputRef.current) multiReferenceInputRef.current.value = "";
  }

  function clearReference() {
    clearMultiReferences();
    setReferenceFile(null);
    setSelectedReferenceAssetPath(null);
    setReferencePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }
  function selectReferenceFile(file: File | null) {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setMessage({ type: "error", text: "Use a JPEG, PNG, or WebP image for your reference." });
      return;
    }
    if (file.size > config.maxUploadMb * 1024 * 1024) {
      setMessage({ type: "error", text: `This image is larger than the ${config.maxUploadMb}MB upload limit.` });
      return;
    }
    clearMultiReferences();
    setReferenceFile(file);
    setSelectedReferenceAssetPath(null);
    setReferencePreview(URL.createObjectURL(file));
    const compatible = modelsForKind.find((candidate) => candidate.ready && (kind === "video" ? candidate.capabilities.imageToVideo : candidate.capabilities.referenceImage));
    if (compatible) {
      setModelId(compatible.id);
      setMessage({ type: "info", text: `Reference loaded. Switched to ${compatible.label}.` });
    } else {
      setMessage({ type: "error", text: "No configured engine currently accepts reference images. Your upload is preserved." });
    }
  }

  function clearEnd() {
    setEndEnabled(false);
    setEndFile(null);
    setEndPreview(null);
    if (endInputRef.current) endInputRef.current.value = "";
  }

  /* ------------------------------- model state ------------------------------ */

  const modelsForKind = useMemo(
    () => config.models.filter((m) => m.modality === kind && m.ready),
    [config.models, kind]
  );
  const currentModel: CatalogModelPublic | undefined = useMemo(
    () => modelsForKind.find((m) => m.id === modelId) ?? modelsForKind[0],
    [modelId, modelsForKind]
  );

  useEffect(() => {
    if (modelsForKind.length > 0 && !modelsForKind.some((m) => m.id === modelId)) {
      const workflow = searchParams.get("workflow") ?? tool?.workflow;
      const preferred = tool?.preferredModelId
        ? modelsForKind.find((m) => m.id === tool?.preferredModelId)
        : undefined;
      const workflowModel = workflow === "video-audio"
        ? modelsForKind.find((m) => m.capabilities.audio && m.capabilities.textToVideo)
          ?? modelsForKind.find((m) => m.capabilities.audio)
        : workflow === "image-to-video"
          ? modelsForKind.find((m) => m.capabilities.imageToVideo)
          : workflow === "text-to-video"
          ? modelsForKind.find((m) => m.capabilities.textToVideo)
          : workflow === "image-edit" || workflow === "pose"
            ? modelsForKind.find((m) => m.id === "qwen-image-2.1-pro-edit") ?? modelsForKind.find((m) => m.capabilities.referenceImage)
            : workflow === "video-extension" || workflow === "video-studio"
              ? modelsForKind.find((m) => m.capabilities.videoExtend)
              : undefined;
      const localFirst = modelsForKind.find((m) => m.provider === "custom-image" || m.provider === "custom-llm");
      setModelId((preferred ?? workflowModel ?? localFirst ?? modelsForKind[0]).id);
    }
  }, [modelsForKind, modelId, searchParams, tool]);

  useEffect(() => {
    if (!currentModel) return;
    if (currentModel.durations.length > 0 && !currentModel.durations.includes(duration)) {
      setDuration(currentModel.durations[currentModel.durations.length - 1]);
    }
    if (currentModel.resolutions.length > 0 && !currentModel.resolutions.includes(resolution)) {
      setResolution(currentModel.resolutions[0]);
    }
    if (currentModel?.provider === "qwen-nsfw-lora" && !["1:1", "16:9", "9:16"].includes(aspect)) setAspect("1:1");
  }, [currentModel, duration, resolution, aspect]);

  const caps = currentModel?.capabilities;
  const isNsfwModel = currentModel?.provider === "qwen-nsfw-lora";
  const isMultiReferenceModel = currentModel?.id === "qwen-image-2.1-pro-edit";
  const isVideo = kind === "video";
  const pendingHistoryIds = useMemo(
    () => jobs
      .filter((job) => ["queued", "processing", "storage_failed"].includes(job.status) && job.id !== activeJob?.id)
      .map((job) => job.id)
      .join(","),
    [jobs, activeJob?.id]
  );
  const cost = isVideo
    ? Math.max(1, Math.ceil((config.videoCreditCost * duration) / 5))
    : config.imageCreditCost;

  /* ------------------------------- data loading ------------------------------ */

  const refreshAccount = useCallback(async () => {
    if (!supabase) {
      setReady(true);
      return;
    }

    try {
      const { data: { user: currentUser } } = await supabase.auth.getUser();
      setUser(currentUser);
      // Reveal the workspace as soon as authentication is known. Profile,
      // history and admin data load in parallel without blocking first paint.
      setReady(true);
      if (!currentUser) return;

      const [profileResult, generationsResponse] = await Promise.all([
        supabase.from("profiles")
          .select("credits,role,age_verified_at")
          .eq("id", currentUser.id)
          .single(),
        fetch("/api/generations?limit=18", { cache: "no-store" }),
      ]);

      const { data } = profileResult;
      if (data) {
        setAgeVerified(Boolean(data.age_verified_at));
        setCredits(data.credits);
        const isAdmin = data.role === "admin";
        setRole(isAdmin ? "admin" : "customer");
        if (isAdmin) {
          const adminResponse = await fetch("/api/admin/credits", { cache: "no-store" });
          if (adminResponse.ok) {
            const adminPayload = await adminResponse.json();
            setAdminUsers(adminPayload.users || []);
          }
        } else {
          setAdminUsers([]);
        }
      }

      if (generationsResponse.ok) {
        const payload = await generationsResponse.json();
        setJobs(payload.generations || []);
      }
    } catch {
      // Keep the authenticated shell usable; secondary account data can retry
      // on the next auth event or user action.
      setReady(true);
    }
  }, [supabase]);

  useEffect(() => {
    void fetch("/api/config", { cache: "no-store" })
      .then((response) => response.json())
      .then((payload: AppConfig) => {
        setConfig({ ...defaultConfig, ...payload });
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    const path = referencePath;
    if (!path || !user || !ageVerified || !tool?.needsReference) return;
    let cancelled = false;
    void fetch(`/api/uploads?path=${encodeURIComponent(path)}`, { cache: "no-store" })
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || "Could not load the saved reference image.");
        if (!cancelled) {
          setSelectedReferenceAssetPath(payload.path);
          setReferencePreview(payload.signedUrl);
          setMessage({ type: "info", text: "Saved image loaded as your reference. Add a motion prompt, then generate." });
        }
      })
      .catch((error) => {
        if (!cancelled) setMessage({ type: "error", text: error instanceof Error ? error.message : "Could not load the saved reference image." });
      });
    return () => { cancelled = true; };
  }, [referencePath, user, ageVerified, tool?.needsReference, selectedReferenceAssetPath]);

  useEffect(() => {
    if (!supabase) {
      setReady(true);
      return;
    }
    void refreshAccount().finally(() => setReady(true));
    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => {
      void refreshAccount();
    });
    return () => subscription.unsubscribe();
  }, [supabase, refreshAccount]);

  /* ------------------------------- job polling ------------------------------- */

  useEffect(() => {
    if (!activeJob || !["queued", "processing", "storage_failed"].includes(activeJob.status)) return;
    const jobId = activeJob.id;
    const timer = window.setInterval(async () => {
      try {
        const response = await fetch(`/api/generations/${jobId}`, { cache: "no-store" });
        const payload = await response.json();
        if (response.ok) {
          setActiveJob(payload);
          if (!["queued", "processing", "storage_failed"].includes(payload.status)) {
            window.clearInterval(timer);
            await refreshAccount();
          }
        }
      } catch {
        // Transient network error — polling continues; state is never fabricated.
      }
    }, 10000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeJob?.id, activeJob?.status]);

  // Keep pending task-library cards live even after a reload or when the
  // user switches to another generation. The selected preview has its own poller.
  useEffect(() => {
    if (!pendingHistoryIds) return;
    const ids = pendingHistoryIds.split(",");
    const pollHistory = async () => {
      if (historyPollBusyRef.current) return;
      historyPollBusyRef.current = true;
      try {
        const results = await Promise.all(ids.map(async (id) => {
          const response = await fetch(`/api/generations/${id}`, { cache: "no-store" });
          if (!response.ok) return null;
          return await response.json() as Job;
        }));
        const updates = results.filter((job): job is Job => Boolean(job));
        if (!updates.length) return;
        setJobs((previous) => previous.map((job) => updates.find((next) => next.id === job.id) || job));
        if (updates.some((next) => !["queued", "processing", "storage_failed"].includes(next.status))) {
          await refreshAccount();
        }
      } catch {
        // Keep last known values and retry on the next interval.
      } finally {
        historyPollBusyRef.current = false;
      }
    };
    void pollHistory();
    const timer = window.setInterval(() => void pollHistory(), 8000);
    return () => window.clearInterval(timer);
  }, [pendingHistoryIds, refreshAccount]);

  /* --------------------------------- actions -------------------------------- */

  async function uploadOne(file: File): Promise<string> {
    const upload = new FormData();
    upload.append("file", file);
    const response = await fetch("/api/uploads", { method: "POST", body: upload });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || "Reference image upload failed.");
    return payload.path as string;
  }

  const promptIdeas = useMemo(
    () => (tool ? (PROMPT_EXAMPLES[tool.slug] ?? PRESETS) : PRESETS),
    [tool]
  );

  function addLoraPreset(preset: (typeof LORA_PRESETS)[number]) {
    setLoras((current) =>
      current.length >= MAX_LORAS || current.some((lora) => lora.url === preset.url)
        ? current
        : [...current, { url: preset.url, scale: preset.defaultScale, name: preset.name }]
    );
    setLoraPickerOpen(false);
  }

  function addLoraUrl() {
    const url = loraUrl.trim();
    if (!url) return;
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== "https:") throw new Error("https required");
    } catch {
      setMessage({ type: "error", text: "LoRA URLs must be https links to a .safetensors file (Hugging Face, GitHub or Civitai)." });
      return;
    }
    setLoras((current) =>
      current.length >= MAX_LORAS || current.some((lora) => lora.url === url)
        ? current
        : [...current, { url, scale: 1 }]
    );
    setLoraUrl("");
    setLoraPickerOpen(false);
  }

  function buildSettings() {
    return {
      modelId: currentModel?.id ?? "",
      durationSeconds: isVideo ? duration : 0,
      resolution,
      aspectRatio: aspect,
      mode,
      cameraMovement: camera,
      guidance: 5,
      audio: Boolean(caps?.audio && audio),
      sensitive: isNsfwModel || (sensitive && !isMultiReferenceModel),
      ...(isNsfwModel ? { nsfwLoraStrength, nsfwSteps, nsfwSeed } : {}),
    };
  }

  function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    if (!currentModel) {
      setMessage({ type: "error", text: "The generation engine for this tool is not ready. Check the configured provider connection and try again." });
      return;
    }
    if (multiReferenceFiles.length > 0 && !isMultiReferenceModel) {
      setMessage({ type: "error", text: "Select Qwen Image 2.1 Pro · Multi-Reference Edit to use multiple uploaded images." });
      return;
    }
    if (isNsfwModel && !sensitiveConsent) {
      setGateOpen(true);
      return;
    }
    if (!consentAuth || !consentNoMinors) {
      setMessage({ type: "error", text: "Confirm both statements before generating." });
      return;
    }
    if (loras.length > 0 && !currentModel.capabilities.loras) {
      setMessage({ type: "error", text: `${currentModel.label} does not accept LoRA adapters — remove them or switch to a LoRA-capable engine.` });
      return;
    }
    if (tool?.needsReference && !referenceFile && !selectedReferenceAssetPath && multiReferenceFiles.length === 0) {
      setMessage({ type: "error", text: `Upload a reference image before using ${tool.name}.` });
      return;
    }
    if (endEnabled && !endFile) {
      setMessage({ type: "error", text: "Upload the end frame or turn off the end-frame option." });
      return;
    }
    if (endEnabled && !referenceFile && !selectedReferenceAssetPath) {
      setMessage({ type: "error", text: "Upload a start frame before adding an end frame." });
      return;
    }
    setConfirmOpen(true);
  }

  async function submitGeneration() {
    if (!currentModel || busy) return;
    setConfirmOpen(false);
    setBusy(true);
    setMessage(null);
    try {
      let referenceAssetPath: string | undefined = selectedReferenceAssetPath || undefined;
      let referenceAssetPaths: string[] | undefined;
      let endAssetPath: string | undefined;
      if (multiReferenceFiles.length > 0) {
        referenceAssetPaths = await Promise.all(multiReferenceFiles.map((file) => uploadOne(file)));
        referenceAssetPath = referenceAssetPaths[0];
      } else if (referenceFile) referenceAssetPath = await uploadOne(referenceFile);
      if (endEnabled && endFile) endAssetPath = await uploadOne(endFile);

      const response = await fetch("/api/generations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind,
          prompt,
          settings: buildSettings(),
          referenceAssetPath,
          referenceAssetPaths,
          endAssetPath,
          sensitiveConsent: sensitive ? sensitiveConsent || undefined : undefined,
          toolSlug: tool?.slug,
          loras: loras.length > 0 ? loras : undefined,
        })
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Generation request failed.");
      setActiveJob({
        id: payload.id,
        kind,
        prompt,
        aspect_ratio: aspect,
        status: payload.status,
        model_id: currentModel.id,
        created_at: new Date().toISOString()
      });
      setMessage({ type: "info", text: "Your request was accepted by the configured provider." });
      await refreshAccount();
    } catch (error) {
      setMessage({ type: "error", text: error instanceof Error ? error.message : "Could not start generation." });
    } finally {
      setBusy(false);
    }
  }

  function useGeneratedImageAsVideoSource(job: Job) {
    if (job.kind !== "image" || job.status !== "succeeded" || !job.asset_path) return;
    const query = new URLSearchParams({
      referenceAssetPath: job.asset_path,
      prompt: `Animate this image naturally while preserving its subject, composition and visual identity. Original scene: ${job.prompt}. Motion: `,
    });
    window.location.assign(`/tools/image-to-video?${query.toString()}`);
  }

  async function extend(job: Job) {
    setMessage(null);
    setBusy(true);
    try {
      const jobSettings = job.settings as GenerationSettingsSnapshot | null;
      const response = await fetch("/api/generations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "video",
          prompt: job.prompt,
          settings: {
            modelId: jobSettings?.modelId || job.model_id || currentModel?.id || "",
            durationSeconds: 5,
            resolution: jobSettings?.resolution || "480p",
            aspectRatio: job.aspect_ratio,
            mode: jobSettings?.mode || "standard",
            cameraMovement: jobSettings?.cameraMovement || "static",
            guidance: jobSettings?.guidance ?? 5,
            audio: false,
            sensitive: jobSettings?.sensitive ?? false,
          },
          videoAssetPath: job.asset_path || undefined,
          extendedFrom: job.id,
        })
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Extension request failed.");
      setActiveJob({
        id: payload.id,
        kind: "video",
        prompt: job.prompt,
        aspect_ratio: job.aspect_ratio,
        status: payload.status,
        model_id: job.model_id,
        extended_from: job.id,
        created_at: new Date().toISOString(),
      });
      setMessage({ type: "info", text: "Continuation job accepted — extending the clip by 5 seconds." });
      await refreshAccount();
    } catch (error) {
      setMessage({ type: "error", text: error instanceof Error ? error.message : "Could not extend the clip." });
    } finally {
      setBusy(false);
    }
  }

  async function patchJob(job: Job, patch: { favorite?: boolean; rating?: 1 | -1 | null }) {
    try {
      const response = await fetch(`/api/generations/${job.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Update failed.");
      const merge = (j: Job): Job => (j.id === job.id ? { ...j, ...payload } : j);
      setJobs((prev) => prev.map(merge));
      setActiveJob((prev) => (prev ? merge(prev) : prev));
    } catch (error) {
      setMessage({ type: "error", text: error instanceof Error ? error.message : "Update failed." });
    }
  }

  async function enhancePrompt() {
    setAssistBusy(true);
    setMessage(null);
    try {
      const response = await fetch("/api/assist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, mode: "enhance" }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Prompt assistant failed.");
      setPrompt(String(payload.text || "").slice(0, 2500));
    } catch (error) {
      setMessage({ type: "error", text: error instanceof Error ? error.message : "Prompt assistant failed." });
    } finally {
      setAssistBusy(false);
    }
  }

  async function adjustCredits(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    setAdminBusy(true);
    setAdminMessage("");
    try {
      const response = await fetch("/api/admin/credits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: String(form.get("userId") || ""),
          amount: Number(form.get("amount")),
          reason: String(form.get("reason") || "")
        })
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Credit adjustment failed.");
      setAdminMessage("Credit adjustment applied.");
      formElement.reset();
      await refreshAccount();
    } catch (error) {
      setAdminMessage(error instanceof Error ? error.message : "Credit adjustment failed.");
    } finally {
      setAdminBusy(false);
    }
  }

  async function verifyAge(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAgeBusy(true);
    setAgeError("");
    try {
      const response = await fetch("/api/age-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dateOfBirth, confirm: true }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Age verification failed.");
      setAgeVerified(true);
    } catch (error) {
      setAgeError(error instanceof Error ? error.message : "Age verification failed.");
    } finally {
      setAgeBusy(false);
    }
  }

  async function signOut() {
    if (!supabase) return;
    await supabase.auth.signOut();
    setUser(null);
    setCredits(null);
    setJobs([]);
    setActiveJob(null);
    window.location.assign("/");
  }

  /* -------------------------------- rendering -------------------------------- */

  if (!supabase) return <ConfigScreen />;
  if (!ready) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <LoaderCircle size={22} className="animate-spin text-lime" />
      </main>
    );
  }
  if (!user) return <SignedOutScreen />;
  if (!ageVerified) {
    return (
      <main className="flex min-h-screen items-center justify-center px-5 py-10">
        <section className="glass-strong w-full max-w-lg rounded-[1.75rem] p-7 sm:p-10">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-lime/25 bg-lime/10 text-lime">
            <ShieldCheck size={26} />
          </div>
          <p className="mt-6 text-[10px] font-semibold uppercase tracking-[0.2em] text-lime">NEXORA · Age assurance</p>
          <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-white">Adults only. 18+</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted">Confirm your date of birth to enter the studio. Your date of birth is checked on the server and is not stored; NEXORA records only the confirmation timestamp and verification method.</p>
          <form onSubmit={verifyAge} className="mt-7 space-y-4">
            <label className="block text-xs font-semibold text-white/80" htmlFor="nexora-dob">Date of birth</label>
            <input id="nexora-dob" type="date" required max={new Date().toISOString().slice(0,10)} value={dateOfBirth} onChange={(event) => setDateOfBirth(event.target.value)} className="w-full rounded-xl border border-line bg-white/[0.04] px-4 py-3 text-sm text-white [color-scheme:dark]" />
            <label className="flex items-start gap-3 rounded-xl border border-line bg-white/[0.02] p-3.5 text-xs leading-relaxed text-white/80">
              <input type="checkbox" required className="mt-0.5 accent-lime" />
              I confirm that this date of birth is accurate and that I am at least 18 years old.
            </label>
            {ageError && <p role="alert" className="text-xs text-rose">{ageError}</p>}
            <button type="submit" disabled={ageBusy || !dateOfBirth} className="btn-primary w-full justify-center disabled:cursor-not-allowed disabled:opacity-50">
              {ageBusy ? <LoaderCircle size={16} className="animate-spin" /> : <ShieldCheck size={16} />}
              {ageBusy ? "Checking age…" : "Confirm and enter NEXORA"}
            </button>
          </form>
          <p className="mt-5 text-[11px] leading-relaxed text-dim">This is a date-of-birth self-declaration, not an identity-document or biometric age check. A stronger third-party age-assurance provider can be connected before launch.</p>
          <button type="button" onClick={signOut} className="btn-ghost mt-4 w-full justify-center text-xs">Sign out</button>
        </section>
      </main>
    );
  }

  const displayEmail = user.email || "NEXORA creator";
  const promptReady = prompt.trim().length >= 3;
  const providersReady = modelsForKind.length > 0;
  const visibleJobs = activeJob
    ? [activeJob, ...jobs.filter((job) => job.id !== activeJob.id)]
    : jobs;
  const filteredJobs = visibleJobs.filter((job) =>
    libraryFilter === "all" ? true :
    libraryFilter === "images" ? job.kind === "image" :
    libraryFilter === "videos" ? job.kind === "video" :
    Boolean(job.favorite)
  );
  const filterCounts: Record<LibraryFilter, number> = {
    all: visibleJobs.length,
    images: visibleJobs.filter((j) => j.kind === "image").length,
    videos: visibleJobs.filter((j) => j.kind === "video").length,
    favorites: visibleJobs.filter((j) => j.favorite).length,
  };
  const canExtend = Boolean(activeJob?.model_id
    ? config.models.find((m) => m.id === activeJob?.model_id)?.capabilities.videoExtend
    : false);

  return (
    <main className="min-h-screen lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <aside className="border-b border-white/[.07] bg-[#0b101a] lg:sticky lg:top-0 lg:h-screen lg:border-b-0 lg:border-r">
        <div className="flex h-full flex-col p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3 px-1 py-1">
            <Link href="/studio" aria-label="NEXORA home"><Logo /></Link>
            <span className="rounded-full border border-lime/20 bg-lime/[.08] px-2 py-1 text-[8px] font-bold uppercase tracking-[.15em] text-lime">Studio</span>
          </div>
          <p className="mb-2 mt-9 px-3 text-[9px] font-bold uppercase tracking-[.22em] text-dim">Workspace</p>
          <nav className="flex flex-row gap-1 overflow-x-auto scrollbar-none lg:flex-col" aria-label="Studio workspace">
            {[
              { href: "/studio", label: "Create", icon: WandSparkles, key: "create" },
              { href: "/studio/library", label: "Your library", icon: Library, key: "library" },
              { href: "/studio/credits", label: "Credits", icon: Zap, key: "credits" },
            ].map((item) => (
              <Link key={item.href} href={item.href} aria-current={view === item.key ? "page" : undefined} className={`group flex shrink-0 items-center gap-3 rounded-xl border px-3.5 py-3 text-[11px] font-semibold transition-all ${view === item.key ? "border-lime/20 bg-lime/[.09] text-white shadow-[inset_0_1px_0_rgba(255,255,255,.08)]" : "border-transparent text-muted hover:border-white/10 hover:bg-white/[.045] hover:text-white"}`}>
                <item.icon size={15} className={view === item.key ? "text-lime" : "text-dim group-hover:text-lime"} /> {item.label}
              </Link>
            ))}
          </nav>
          <p className="mb-2 mt-8 px-3 text-[9px] font-bold uppercase tracking-[.22em] text-dim">Explore</p>
          <nav className="flex flex-row gap-1 overflow-x-auto scrollbar-none lg:flex-col" aria-label="NEXORA tools">
            {[
              { href: "/chat", label: "AI Chat", icon: MessageSquare },
              { href: "/tools", label: "Toolbox", icon: LayoutGrid },
              { href: "/tasks", label: "Tasks", icon: Library },
              { href: "/profile", label: "Profile", icon: ShieldCheck },
            ].map((item) => (
              <Link key={item.href} href={item.href} className="group flex shrink-0 items-center gap-3 rounded-xl border border-transparent px-3.5 py-3 text-[11px] font-semibold text-muted transition-all hover:border-white/10 hover:bg-white/[.045] hover:text-white">
                <item.icon size={15} className="text-dim group-hover:text-cyan" /> {item.label}
              </Link>
            ))}
            {role === "admin" && <Link href="/studio/admin" aria-current={view === "admin" ? "page" : undefined} className={`flex shrink-0 items-center gap-3 rounded-xl border px-3.5 py-3 text-[11px] font-semibold ${view === "admin" ? "border-lime/20 bg-lime/[.08] text-lime" : "border-transparent text-muted hover:bg-white/[.045]"}`}><ShieldCheck size={15}/> Admin controls</Link>}
          </nav>
          <div className="mt-auto hidden rounded-2xl border border-white/10 bg-white/[.035] p-4 lg:block">
            <div className="flex items-center justify-between">
              <p className="text-[9px] font-bold uppercase tracking-[.18em] text-dim">Credit balance</p>
              <Zap size={13} className="text-lime" />
            </div>
            <p className="mt-2 font-display text-3xl font-bold tracking-tight text-white">{credits === null ? "—" : credits.toLocaleString()}</p>
            <Link href="/studio/credits" className="mt-2 inline-flex items-center gap-1 text-[10px] font-semibold text-cyan hover:underline">View usage <ArrowUpRight size={11}/></Link>
          </div>
          <div className="mt-4 flex items-center gap-3 rounded-2xl border border-white/[.09] bg-white/[.035] px-3 py-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-lime/30 to-cyan/25 text-xs font-bold text-white">{displayEmail.slice(0, 1).toUpperCase()}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[10px] font-semibold text-white/85">{displayEmail}</p>
              <p className="mt-0.5 flex items-center gap-1 text-[9px] uppercase tracking-[.12em] text-dim"><ShieldCheck size={9} className="text-mint"/>{role === "admin" ? "Administrator" : "Member"}</p>
            </div>
            <button type="button" onClick={signOut} className="btn-ghost !p-2" aria-label="Sign out"><LogOut size={13}/></button>
          </div>
        </div>
      </aside>

      <section className="min-w-0">
        <header className="sticky top-0 z-30 flex min-h-[62px] items-center justify-between gap-3 border-b border-white/[.07] bg-[#0a0f19] px-4 sm:px-7">
          <div className="flex items-center gap-2 text-[11px] font-medium text-muted"><span className="text-white/90">{tool ? "Tools" : "Workspace"}</span><span className="text-white/20">/</span><span className="text-lime">{tool ? tool.name : view === "create" ? "Create" : view === "library" ? "Your library" : view === "credits" ? "Credits" : "Admin controls"}</span></div>
          <div className="flex items-center gap-2">
            {providersReady ? <span className="pill border-mint/25 bg-mint/10 text-mint"><span className="dot-live"/> Providers configured</span> : <span className="pill border-amber/25 bg-amber/10 text-amber"><AlertTriangle size={11}/> Providers need setup</span>}
            {config.sensitiveEnabled && sensitive && <span className="pill border-rose/25 bg-rose/10 text-rose"><ShieldAlert size={11}/> 18+ mode</span>}
          </div>
        </header>

        <div className="mx-auto w-full max-w-[1400px] px-5 pb-12 pt-6 sm:px-5 sm:pt-8">
          <div id="create" className="mb-6 flex flex-wrap items-end justify-between gap-4 scroll-mt-24">
            <div>
              <p className="text-[9px] font-bold uppercase tracking-[.22em] text-lime">{tool ? (tool.category === "Images" ? "Image tool" : "Video tool") : view === "create" ? "Creative workspace" : view === "library" ? "Your creations" : view === "credits" ? "Account" : "Management"}</p>
              <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-white sm:text-[32px]">{tool ? <>Create with <span className="gradient-text">{tool.name}.</span></> : view === "create" ? <>Create something <span className="gradient-text">remarkable.</span></> : view === "library" ? <>Your creative <span className="gradient-text">library.</span></> : view === "credits" ? <>Credits & <span className="gradient-text">usage.</span></> : <>Studio <span className="gradient-text">admin.</span></>}</h1>
              <p className="mt-1.5 text-xs text-muted">{tool ? tool.desc : view === "create" ? "Images, motion and visual ideas — all in one focused space." : view === "library" ? "All your generated images and videos, in one place." : view === "credits" ? "Track your balance and understand generation costs." : "Manage member credit balances."}</p>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-white/[.08] bg-white/[.025] px-3 py-2 text-[10px] text-muted"><span className="h-1.5 w-1.5 rounded-full bg-mint"/>{displayEmail}</div>
          </div>

          {tool && (
            <div className="mb-6 grid gap-2 sm:grid-cols-4">
              {tool.steps.map((step, index) => (
                <div key={step} className="flex items-center gap-2.5 rounded-xl border border-line bg-white/[0.02] px-3.5 py-2.5">
                  <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-lime/15 text-[9px] font-bold text-lime">{index + 1}</span>
                  <p className="text-[10px] font-medium text-muted">{step}</p>
                </div>
              ))}
            </div>
          )}

          <div className={view === "create" ? "mt-8 grid gap-6 xl:grid-cols-[minmax(0,460px)_minmax(0,1fr)]" : "mt-2"}>
            {/* ============================ compose column ============================ */}
            {view === "create" && (<form onSubmit={generate} className="space-y-5">
              {!tool && (
              <div className="flex items-center gap-2 rounded-2xl border border-line bg-panel p-1.5" role="group" aria-label="Generation type">
                {(["image", "video"] as const).map((value) => {
                  const active = kind === value;
                  const Icon = value === "image" ? ImageIcon : Film;
                  return (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        if (value === kind) return;
                        setKind(value);
                        setModelId("");
                        clearEnd();
                      }}
                      className={cn(
                        "flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-semibold capitalize transition-colors",
                        active ? "bg-white/[0.09] text-white shadow-inner" : "text-muted hover:bg-white/[0.04] hover:text-white"
                      )}
                    >
                      <Icon size={15} className={active ? "text-lime" : "text-dim"} />
                      {value} generation
                    </button>
                  );
                })}
              </div>

              )}

              {/* Image and Prompt */}
              <div className="glass-strong rounded-3xl p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="grid h-8 w-8 place-items-center rounded-xl bg-lime/12 text-lime">
                      {isVideo ? <Film size={15} /> : <ImageIcon size={15} />}
                    </span>
                    <h2 className="font-display text-base font-semibold text-white/95">
                      {isVideo ? "Image and Prompt" : "Image Generation"}
                    </h2>
                  </div>
                  {caps?.startEndFrame && (
                    <button
                      type="button"
                      onClick={() => {
                        if (endEnabled) {
                          clearEnd();
                          setInputSlot("start");
                        } else {
                          setEndEnabled(true);
                          setInputSlot("end");
                        }
                      }}
                      className={cn("pill cursor-pointer", endEnabled ? "border-lime/40 bg-lime/15 text-white" : "")}
                    >
                      {endEnabled ? "Remove End Frame" : "Add End Frame"}
                    </button>
                  )}
                </div>

                <p className="mt-3 text-[10px] text-dim">
                  JPEG / PNG / WebP files up to {config.maxUploadMb}MB
                </p>

                {endEnabled && (
                  <div className="mt-3 flex gap-1.5" role="tablist" aria-label="Input slots">
                    {([["start", "Start frame"], ["end", "End frame"]] as const).map(([slot, label]) => (
                      <button
                        key={slot}
                        type="button"
                        role="tab"
                        aria-selected={inputSlot === slot}
                        onClick={() => setInputSlot(slot)}
                        className={cn(
                          "pill cursor-pointer transition-colors",
                          inputSlot === slot ? "border-lime/40 bg-lime/15 text-white" : "hover:border-white/15"
                        )}
                      >
                        {label}
                        {slot === "start" ? (referenceFile || selectedReferenceAssetPath ? " · ready" : "") : endFile ? " · ready" : ""}
                      </button>
                    ))}
                  </div>
                )}

                {isMultiReferenceModel && (
                  <div className="mt-3 space-y-3 rounded-2xl border border-lime/20 bg-lime/[.035] p-4">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold text-white/90">Multi-reference image editing</p>
                        <p className="mt-1 text-[10px] text-dim">Upload up to 10 images. The model combines them using your prompt.</p>
                      </div>
                      <span className="rounded-full bg-lime/10 px-2.5 py-1 text-[10px] font-semibold text-lime">{multiReferenceFiles.length}/10</span>
                    </div>
                    {multiReferenceFiles.length > 0 && (
                      <div className="grid grid-cols-5 gap-2">
                        {multiReferencePreviews.map((src, index) => (
                          <div key={`${multiReferenceFiles[index]?.name}-${index}`} className="relative aspect-square overflow-hidden rounded-xl border border-white/10">
                            <Image src={src} alt={`Reference ${index + 1}`} fill unoptimized className="object-cover" />
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="flex gap-2">
                      <label htmlFor="multi-reference-images" className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-white/15 px-3 py-3 text-xs text-white/80 hover:border-lime/40">
                        <UploadCloud size={15} className="text-lime" /> {multiReferenceFiles.length ? "Replace reference images" : "Upload reference images"}
                        <input id="multi-reference-images" ref={multiReferenceInputRef} type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={(event) => selectMultiReferenceFiles(event.target.files)} className="hidden" />
                      </label>
                      {multiReferenceFiles.length > 0 && <button type="button" onClick={clearMultiReferences} className="btn-ghost !px-3">Clear</button>}
                    </div>
                    <p className="text-[10px] text-dim">JPEG / PNG / WebP · up to {Math.min(config.maxUploadMb, 10)}MB each · non-explicit editing only</p>
                  </div>
                )}

                {(isVideo ? caps?.imageToVideo : caps?.referenceImage) && !isMultiReferenceModel ? (
                  <div className="mt-3">
                    {(!endEnabled || inputSlot === "start") && (referenceFile || selectedReferenceAssetPath ? (
                      <div className="flex items-center gap-3 rounded-2xl border border-line bg-white/[0.03] p-3">
                        <Image
                          src={referencePreview || ""}
                          alt="Selected input"
                          width={72}
                          height={72}
                          unoptimized
                          className="h-[72px] w-[72px] rounded-xl object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-white/85">{referenceFile?.name || "Generated NEXORA image"}</p>
                          <p className="mt-0.5 text-[10px] text-dim">{referenceFile ? `${(referenceFile.size / 1024 / 1024).toFixed(2)} MB · ready` : "Saved image · ready for video"}</p>
                        </div>
                        <button type="button" onClick={clearReference} className="btn-ghost !p-2" aria-label="Remove">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ) : (
                      <label
                        htmlFor="reference-image"
                        className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-white/12 bg-white/[0.015] px-4 py-7 text-center transition-colors hover:border-lime/35"
                        onDragOver={(event) => { event.preventDefault(); event.currentTarget.classList.add("border-lime/50", "bg-lime/[.04]"); }}
                        onDragLeave={(event) => { event.currentTarget.classList.remove("border-lime/50", "bg-lime/[.04]"); }}
                        onDrop={(event) => { event.preventDefault(); event.currentTarget.classList.remove("border-lime/50", "bg-lime/[.04]"); selectReferenceFile(event.dataTransfer.files?.[0] || null); }}
                      >
                        <span className="grid h-10 w-10 place-items-center rounded-xl bg-lime/10 text-lime">
                          <UploadCloud size={17} />
                        </span>
                        <span className="text-xs font-semibold text-white/80">
                          {isVideo ? (tool?.needsReference ? "Start frame (required)" : "Start frame (optional)") : (tool?.needsReference ? "Reference image (required)" : "Reference image (optional)") }
                        </span>
                        <span className="text-[10px] text-dim">Tap to browse or capture · drag/drop supported</span>
                        <input
                          id="reference-image"
                          ref={fileInputRef}
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(event) => selectReferenceFile(event.target.files?.[0] || null)}
                          className="hidden"
                        />
                      </label>
                    ))}

                    {endEnabled && inputSlot === "end" && (
                      <div className="mt-3">
                        {endFile ? (
                          <div className="flex items-center gap-3 rounded-2xl border border-line bg-white/[0.03] p-3">
                            <Image
                              src={endPreview || ""}
                              alt="Selected end frame"
                              width={56}
                              height={56}
                              unoptimized
                              className="h-14 w-14 rounded-xl object-cover"
                            />
                            <p className="flex-1 truncate text-xs text-white/85">{endFile.name}</p>
                            <button type="button" onClick={clearEnd} className="btn-ghost !p-2" aria-label="Remove end frame">
                              <Trash2 size={13} />
                            </button>
                          </div>
                        ) : (
                          <label
                            htmlFor="end-image"
                            className="flex cursor-pointer items-center gap-3 rounded-2xl border border-dashed border-white/12 bg-white/[0.015] px-4 py-4 text-xs text-muted hover:border-lime/35"
                          >
                            <Plus size={15} className="text-lime" /> End frame image
                            <input
                              id="end-image"
                              ref={endInputRef}
                              type="file"
                              accept="image/jpeg,image/png,image/webp"
                              onChange={(event) => {
                                const file = event.target.files?.[0] || null;
                                setEndFile(file);
                                setEndPreview(file ? URL.createObjectURL(file) : null);
                              }}
                              className="hidden"
                            />
                          </label>
                        )}
                      </div>
                    )}
                  </div>
                ) : !isMultiReferenceModel ? (
                  <p className="mt-3 rounded-xl border border-line bg-white/[0.02] px-3.5 py-2.5 text-[10px] text-dim">
                    {isVideo ? `${currentModel?.label} is a text-to-video model — reference images are not supported.` : `${currentModel?.label} is a text-to-image model — reference editing is not supported.`}
                  </p>
                ) : null}
              </div>

              {/* Prompt */}
              <section className="glass-strong rounded-3xl p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[9px] font-bold uppercase tracking-[.2em] text-lime">Creative direction</p>
                    <h2 className="mt-1 font-display text-lg font-semibold text-white/95">Your prompt</h2>
                    <p className="mt-1 text-xs leading-relaxed text-muted">Describe the subject, scene, style, lighting, composition and motion.</p>
                  </div>
                  <div className="flex shrink-0 gap-1.5">
                    <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(prompt); setMessage({type:"info",text:"Prompt copied to clipboard."}); } catch { setMessage({type:"error",text:"Clipboard access is unavailable. Select and copy the prompt manually."}); } }} disabled={!prompt.trim()} className="btn-ghost rounded-xl border border-line !px-3 !py-2 text-[10px]" aria-label="Copy prompt">
                      <Copy size={13}/> Copy
                    </button>
                    <button type="button" onClick={() => setPrompt("")} disabled={!prompt} className="btn-ghost rounded-xl border border-line !px-3 !py-2 text-[10px]" aria-label="Clear prompt">
                      <Trash2 size={13}/> Clear
                    </button>
                  </div>
                </div>
                <label htmlFor="nexora-prompt" className="sr-only">Describe your image or video</label>
                <textarea
                  id="nexora-prompt"
                  value={prompt}
                  onChange={(event) => setPrompt(event.target.value.slice(0, 2500))}
                  maxLength={2500}
                  rows={7}
                  placeholder="Write your idea here…\n\nSubject · environment · visual style · lighting · lens or camera · composition · mood · motion"
                  className="field mt-4 min-h-[190px] resize-y rounded-2xl border border-white/10 bg-[#090e17]/70 p-4 text-sm leading-7 placeholder:text-white/30 focus:border-cyan/40 focus:ring-2 focus:ring-cyan/10 sm:min-h-[220px]"
                  onPaste={(event) => { const imageItem = Array.from(event.clipboardData.items).find((item) => item.type.startsWith("image/")); const imageFile = imageItem?.getAsFile(); if (imageFile) { event.preventDefault(); selectReferenceFile(imageFile); } }}
                />
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <button type="button" onClick={enhancePrompt} disabled={assistBusy || prompt.trim().length < 1} className="pill cursor-pointer hover:border-lime/40 disabled:opacity-40">
                      {assistBusy ? <LoaderCircle size={12} className="animate-spin" /> : <WandSparkles size={12} />}
                      {assistBusy ? "Improving…" : "Improve prompt"}
                    </button>
                    <button type="button" onClick={() => setPresetOpen((v) => !v)} className="pill cursor-pointer hover:border-lime/40" aria-expanded={presetOpen}>
                      <Sparkles size={12}/> Prompt ideas
                    </button>
                  </div>
                  <span className={cn("text-[10px] tabular-nums", prompt.length >= 2400 ? "text-amber" : "text-dim")}>{prompt.length.toLocaleString()}/2,500</span>
                </div>
                {presetOpen && (
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {promptIdeas.map((preset) => (
                      <button key={preset.slice(0, 30)} type="button" onClick={() => { setPrompt(preset); setPresetOpen(false); }} className="min-w-0 rounded-xl border border-line bg-white/[0.025] px-3.5 py-3 text-left text-xs leading-relaxed text-muted transition hover:border-lime/35 hover:bg-white/[.045] hover:text-white/90">
                        {preset}
                      </button>
                    ))}
                  </div>
                )}
                <p className="mt-3 text-[10px] leading-relaxed text-dim">Tip: specific visual details improve control. Prompt assistance uses the connected text engine and never submits a generation by itself.</p>
              </section>

              {/* Settings */}
              <div className="glass-strong rounded-3xl p-6">
                <div className="flex items-center gap-2.5">
                  <span className="grid h-8 w-8 place-items-center rounded-xl bg-cyan/12 text-cyan"><Gauge size={15} /></span>
                  <h2 className="font-display text-base font-semibold text-white/95">Setting</h2>
                </div>

                {/* Engine (auto-selected per tool) */}
                <div className="mt-5">
                  <p className="mb-2 flex items-center gap-2 text-xs font-semibold text-white/80">
                    <Cpu size={12} className="text-lime" /> {tool?.kind === "image" ? "Checkpoint" : "Engine"}
                  </p>
                  <p className="rounded-xl border border-line bg-white/[0.02] px-3.5 py-2.5 text-[11px] text-muted">
                    {currentModel ? currentModel.label : "No engine connected"}
                    {currentModel ? " · selected automatically for this tool" : ""}
                  </p>
                </div>

                {/* Duration (video only) */}
                {isVideo && (
                  <div className="mt-5">
                    <p className="mb-2 flex items-center gap-2 text-xs font-semibold text-white/80">
                      <Timer size={12} className="text-lime" /> Duration
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {(currentModel?.durations.filter((value) => value > 0) ?? [5, 10]).map((value) => {
                        const enabled = currentModel ? currentModel.durations.includes(value) : true;
                        return (
                          <button
                            key={value}
                            type="button"
                            disabled={!enabled}
                            onClick={() => setDuration(value)}
                            className={cn(
                              "rounded-full border px-4 py-2 text-[11px] font-semibold transition-all duration-200",
                              duration === value
                                ? "border-lime/50 bg-lime/15 text-white"
                                : "border-line bg-white/[0.02] text-muted hover:border-white/20 hover:text-white",
                              !enabled && "cursor-not-allowed opacity-35"
                            )}
                          >
                            {value}s
                          </button>
                        );
                      })}
                    </div>
                    {currentModel && !currentModel.capabilities.directDuration && isVideo && (
                      <p className="mt-1.5 text-[9px] text-dim">Duration conditions the prompt for this model.</p>
                    )}
                  </div>
                )}

                {/* Resolution */}
                <div className="mt-5">
                  <p className="mb-2 text-xs font-semibold text-white/80">Resolution</p>
                  <div className="flex flex-wrap gap-2">
                    {["480p", "720p", "1080p"].map((value) => {
                      const enabled = currentModel ? currentModel.resolutions.includes(value) : true;
                      return (
                        <button
                          key={value}
                          type="button"
                          disabled={!enabled}
                          onClick={() => setResolution(value)}
                          className={cn(
                            "rounded-full border px-4 py-2 text-[11px] font-semibold transition-all duration-200",
                            resolution === value
                              ? "border-lime/50 bg-lime/15 text-white"
                              : "border-line bg-white/[0.02] text-muted hover:border-white/20 hover:text-white",
                            !enabled && "cursor-not-allowed opacity-35"
                          )}
                        >
                          {currentModel?.provider === "gemini-image" && value === "1080p" ? "1K" : value}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Aspect */}
                <div className="mt-5">
                  <p className="mb-2 text-xs font-semibold text-white/80">Aspect ratio</p>
                  <div className="flex flex-wrap gap-2">
                    {(isNsfwModel ? ["1:1", "16:9", "9:16"] : currentModel?.provider === "gemini-video" ? ["16:9", "9:16"] : ASPECTS).map((value) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setAspect(value)}
                        className={cn(
                          "rounded-full border px-3.5 py-2 text-[11px] font-semibold transition-all duration-200",
                          aspect === value
                            ? "border-lime/50 bg-lime/15 text-white"
                            : "border-line bg-white/[0.02] text-muted hover:border-white/20 hover:text-white"
                        )}
                      >
                        {value}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Camera movement is a video prompt control, not device-camera access. */}
                <label className="mt-6 block">
                  <span className="mb-2 flex items-center gap-2 text-xs font-semibold text-white/80">
                    <Camera size={12} className="text-lime" /> Camera movement
                    {!isVideo && <span className="text-[9px] font-normal text-dim">— video only</span>}
                  </span>
                  <div className="relative">
                    <select
                      value={camera}
                      disabled={!isVideo || !currentModel}
                      onChange={(event) => setCamera(event.target.value)}
                      className="field appearance-none pr-10 disabled:opacity-40"
                      aria-label="Generated video camera movement"
                    >
                      {CAMERAS.map((item) => (
                        <option key={item.id} value={item.id}>{item.label}</option>
                      ))}
                    </select>
                    <ChevronDown size={15} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-dim" />
                  </div>
                  <p className="mt-1.5 text-[9px] text-dim">
                    Controls movement in the generated shot; it does not access your phone camera.
                    {!isVideo && " Switch to Video to enable this setting."}
                    {isVideo && !currentModel && " Connect a video engine to enable camera movement."}
                  </p>
                </label>

                {isNsfwModel && (
                  <div className="mt-6 space-y-4 rounded-2xl border border-rose/20 bg-rose/[.045] p-4">
                    <div>
                      <p className="text-xs font-semibold text-white/90">Qwen LoRA controls</p>
                      <p className="mt-1 text-[10px] leading-relaxed text-muted">Fictional adult text-to-image. This Space does not accept reference images or create video.</p>
                    </div>
                    <label className="block">
                      <span className="mb-2 flex justify-between text-[10px] text-white/75"><span>LoRA strength</span><span>{nsfwLoraStrength.toFixed(2)}</span></span>
                      <input aria-label="LoRA strength" type="range" min="0" max="1.5" step="0.05" value={nsfwLoraStrength} onChange={(event) => setNsfwLoraStrength(Number(event.target.value))} className="w-full accent-rose" />
                    </label>
                    <label className="block">
                      <span className="mb-2 flex justify-between text-[10px] text-white/75"><span>Inference steps</span><span>{nsfwSteps}</span></span>
                      <input aria-label="Inference steps" type="range" min="10" max="40" step="1" value={nsfwSteps} onChange={(event) => setNsfwSteps(Number(event.target.value))} className="w-full accent-rose" />
                    </label>
                    <label className="block">
                      <span className="mb-2 block text-[10px] text-white/75">Seed (-1 = random)</span>
                      <input aria-label="Generation seed" type="number" min="-1" max="2147483647" value={nsfwSeed} onChange={(event) => setNsfwSeed(Math.max(-1, Math.min(2147483647, Number.parseInt(event.target.value || "-1", 10))))} className="field w-full" />
                    </label>
                  </div>
                )}

                {/* Audio + sensitive */}
                <div className="mt-6 space-y-3">
                  <div className="flex items-center justify-between gap-4 rounded-2xl border border-line bg-white/[0.02] px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <Volume2 size={14} className={caps?.audio ? "text-cyan" : "text-dim"} />
                      <div>
                        <p className="text-xs font-semibold text-white/85">Synchronized audio</p>
                        <p className="text-[9px] text-dim">
                          {caps?.audio ? `${currentModel?.label} generates A/V-synced output` : "This model produces silent video"}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={Boolean(caps?.audio && audio)}
                      disabled={!caps?.audio}
                      onClick={() => setAudio((value) => !value)}
                      className={cn(
                        "relative h-6 w-11 rounded-full transition-colors duration-200",
                        caps?.audio && audio ? "bg-cyan" : "bg-white/12",
                        !caps?.audio && "cursor-not-allowed opacity-40"
                      )}
                      aria-label="Enable synchronized audio"
                    >
                      <span className={cn(
                        "absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform duration-200",
                        caps?.audio && audio ? "translate-x-[22px]" : "translate-x-0.5"
                      )} />
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-4 rounded-2xl border border-line bg-white/[0.02] px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <ShieldAlert size={14} className={sensitive ? "text-rose" : "text-dim"} />
                      <div>
                        <p className="text-xs font-semibold text-white/85">Sensitive content · 18+</p>
                        <p className="text-[9px] text-dim">
                          {isNsfwModel ? "Required for this adult-only model" : config.sensitiveEnabled ? "Requires the consent gate on every run" : "Disabled on this deployment"}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={sensitive || isNsfwModel}
                      disabled={!config.sensitiveEnabled || isNsfwModel || isMultiReferenceModel}
                      onClick={() => {
                        if (sensitive) {
                          setSensitive(false);
                        } else if (sensitiveConsent) {
                          setSensitive(true);
                        } else {
                          setGateOpen(true);
                        }
                      }}
                      className={cn(
                        "relative h-6 w-11 rounded-full transition-colors duration-200",
                        sensitive || isNsfwModel ? "bg-rose" : "bg-white/12",
                        (!config.sensitiveEnabled || isNsfwModel) && "cursor-not-allowed opacity-40"
                      )}
                    >
                      <span className={cn(
                        "absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform duration-200",
                        sensitive || isNsfwModel ? "translate-x-[22px]" : "translate-x-0.5"
                      )} />
                    </button>
                  </div>
                </div>
              </div>

              {/* LoRAs */}
              <div className="glass-strong rounded-3xl p-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="grid h-8 w-8 place-items-center rounded-xl bg-lime/12 text-lime"><Layers size={15} /></span>
                    <h2 className="font-display text-base font-semibold text-white/95">LoRAs</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setLoraPickerOpen((v) => !v)}
                    disabled={loras.length >= MAX_LORAS}
                    className="pill cursor-pointer hover:border-lime/40 disabled:opacity-40"
                  >
                    <Plus size={11} /> Add LoRA
                  </button>
                </div>

                {loraPickerOpen && (
                  <div className="mt-4 space-y-3">
                    <div className="flex flex-wrap gap-1.5">
                      {LORA_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => addLoraPreset(preset)}
                          disabled={loras.some((lora) => lora.url === preset.url)}
                          title={`${preset.description} · ${preset.source}`}
                          className="pill cursor-pointer hover:border-lime/40 disabled:opacity-40"
                        >
                          {preset.name} <span className="text-dim">{preset.base}</span>
                        </button>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <input
                        value={loraUrl}
                        onChange={(event) => setLoraUrl(event.target.value)}
                        placeholder="Custom .safetensors URL (Hugging Face, GitHub, Civitai)…"
                        className="field flex-1"
                      />
                      <button type="button" onClick={addLoraUrl} className="btn-secondary px-3.5 py-2 text-xs">Add</button>
                    </div>
                  </div>
                )}

                {loras.length === 0 && !loraPickerOpen && (
                  <p className="mt-3 text-[10px] leading-relaxed text-dim">
                    Attach community LoRA styles — real .safetensors adapters (Hugging Face, GitHub, Civitai)
                    with a live weight slider. Applied on LoRA-capable engines; the connected QwenCloud engines
                    don&apos;t accept external adapters, and NEXORA says so instead of pretending. Max {MAX_LORAS}.
                  </p>
                )}

                {loras.map((lora, index) => (
                  <div key={lora.url} className="mt-3 rounded-2xl border border-line bg-white/[0.02] p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-xs font-semibold text-white">
                        {lora.name ?? lora.url.split("/").pop()}
                      </p>
                      <button
                        type="button"
                        onClick={() => setLoras((current) => current.filter((_, i) => i !== index))}
                        className="btn-ghost !p-1"
                        aria-label={`Remove ${lora.name ?? "LoRA"}`}
                      >
                        <X size={12} />
                      </button>
                    </div>
                    <div className="mt-2.5 flex items-center gap-3">
                      <input
                        type="range"
                        min={0}
                        max={1.5}
                        step={0.05}
                        value={lora.scale}
                        onChange={(event) =>
                          setLoras((current) =>
                            current.map((entry, i) => (i === index ? { ...entry, scale: Number(event.target.value) } : entry))
                          )
                        }
                        className="flex-1 accent-[var(--lime)]"
                        aria-label={`${lora.name ?? "LoRA"} weight`}
                      />
                      <span className="w-11 text-right text-[11px] font-semibold text-lime">{lora.scale.toFixed(2)}</span>
                    </div>
                  </div>
                ))}

                {loras.length > 0 && currentModel && !currentModel.capabilities.loras && (
                  <p className="mt-3 rounded-xl border border-amber/25 bg-amber/8 px-3.5 py-2.5 text-[10px] leading-relaxed text-amber">
                    {currentModel.label} does not accept external LoRA adapters. Your adapter settings are kept —
                    generation is blocked while LoRAs are attached to a non-LoRA engine, by design.
                  </p>
                )}
              </div>

              {/* Consent gate */}
              <div className="glass-strong rounded-3xl p-6">
                <h2 className="font-display text-base font-semibold text-white/95">Confirm before generating</h2>
                <p className="mt-1 text-[10px] text-dim">Required for every run. 18+ consenting content only.</p>
                <div className="mt-4 space-y-2.5">
                  <label className={cn(
                    "flex cursor-pointer items-start gap-3 rounded-2xl border p-3.5 text-xs leading-relaxed transition-colors duration-200",
                    consentAuth ? "border-lime/40 bg-lime/10 text-white/90" : "border-line bg-white/[0.02] text-muted hover:border-white/15"
                  )}>
                    <span className={cn("mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-md border", consentAuth ? "border-lime bg-lime text-ink" : "border-white/15 text-transparent")}>
                      <Check size={11} strokeWidth={3} />
                    </span>
                    <input type="checkbox" className="sr-only" checked={consentAuth} onChange={(event) => setConsentAuth(event.target.checked)} />
                    I confirm I have obtained <strong className="mx-1 font-semibold text-white">explicit authorization</strong> from the subject(s) in the uploaded content.
                  </label>
                  <label className={cn(
                    "flex cursor-pointer items-start gap-3 rounded-2xl border p-3.5 text-xs leading-relaxed transition-colors duration-200",
                    consentNoMinors ? "border-lime/40 bg-lime/10 text-white/90" : "border-line bg-white/[0.02] text-muted hover:border-white/15"
                  )}>
                    <span className={cn("mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-md border", consentNoMinors ? "border-lime bg-lime text-ink" : "border-white/15 text-transparent")}>
                      <Check size={11} strokeWidth={3} />
                    </span>
                    <input type="checkbox" className="sr-only" checked={consentNoMinors} onChange={(event) => setConsentNoMinors(event.target.checked)} />
                    I confirm the content strictly <strong className="mx-1 font-semibold text-white">does not contain or involve minors</strong>.
                  </label>
                </div>
              </div>

              {/* Generate bar */}
              <div className="glass-strong flex flex-wrap items-center justify-between gap-4 rounded-3xl p-5">
                <div>
                  <p className="flex items-center gap-2 text-sm font-bold text-white">
                    <Zap size={14} className="text-cyan" /> {cost} credit{cost === 1 ? "" : "s"}
                  </p>
                  <p className="mt-1 text-[10px] text-dim">
                    {isVideo ? `${config.videoCreditCost} per 5s` : "per image"}
                    {" · "}reserved on submit, refunded on failure
                  </p>
                </div>
                <button
                  type="submit"
                  disabled={busy || !promptReady || !currentModel || !consentAuth || !consentNoMinors}
                  className="btn-primary min-w-[190px]"
                >
                  {busy ? (
                    <><LoaderCircle size={16} className="animate-spin" /> Submitting…</>
                  ) : (
                    <>Generate <ArrowUpRight size={16} /></>
                  )}
                </button>
              </div>

              {!providersReady && (
                <p className="rounded-xl border border-amber/25 bg-amber/8 px-4 py-3 text-[11px] leading-relaxed text-amber">
                  No {kind} engine is connected for this deployment yet. Add the server-side
                  QwenCloud media key and matching regional endpoints in Render. NEXORA will not
                  display sample media or pretend a generation succeeded.
                </p>
              )}
            </form>)}

            {/* ============================= preview column ============================ */}
            {view === "create" && (<div className="min-w-0 space-y-8">
              {message && (
                <p className={cn(
                  "rounded-xl border px-4 py-3 text-xs leading-relaxed",
                  message.type === "error"
                    ? "border-rose/25 bg-rose/10 text-rose"
                    : "border-mint/25 bg-mint/10 text-mint"
                )}>
                  {message.text}
                </p>
              )}

              {activeJob ? (
                <JobView
                  job={activeJob}
                  canExtend={canExtend}
                  onFavorite={(job) => void patchJob(job, { favorite: !job.favorite })}
                  onRate={(job, rating) => void patchJob(job, { rating })}
                  onExtend={(job) => void extend(job)}
                  onUseImage={useGeneratedImageAsVideoSource}
                />
              ) : (
                <div className="glass-strong rounded-3xl">
                  <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-dim">Preview</span>
                      <span className="pill border-white/12 bg-white/5 text-white/60">Idle</span>
                    </div>
                  </div>
                  <div className="flex min-h-[300px] flex-col items-center justify-center gap-4 px-8 py-14 text-center">
                    <span className="grid h-16 w-16 place-items-center rounded-3xl border border-lime/25 bg-lime/8 text-lime">
                      <Sparkles size={26} />
                    </span>
                    <div>
                      <p className="font-display text-lg font-semibold text-white/95">Your result lands here</p>
                      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
                        Describe your vision and hit Generate. The preview will show the real provider output when the job completes.
                      </p>
                    </div>
                  </div>
                </div>
              )}

            </div>)}
          </div>

          {view === "library" && (
            <section className="glass-strong rounded-3xl p-5 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div><p className="text-[10px] font-semibold uppercase tracking-[.22em] text-lime">Your work</p><h2 className="mt-2 font-display text-xl font-semibold text-white/95">Recent generations</h2></div>
                <span className="text-[10px] uppercase tracking-[.18em] text-dim">{jobs.length} record{jobs.length === 1 ? "" : "s"}</span>
              </div>
              <div className="mt-4"><LibraryTabs value={libraryFilter} onChange={setLibraryFilter} counts={filterCounts} /></div>
              <div className="mt-5"><LibraryGrid jobs={filteredJobs} activeId={activeJob?.id ?? null} onSelect={setActiveJob} /></div>
              {activeJob && <div className="mt-6"><JobView job={activeJob} canExtend={canExtend} onFavorite={(job) => void patchJob(job, { favorite: !job.favorite })} onRate={(job, rating) => void patchJob(job, { rating })} onExtend={(job) => void extend(job)} onUseImage={useGeneratedImageAsVideoSource} /></div>}
            </section>
          )}
          {view === "credits" && <section className="glass-strong rounded-3xl p-5 sm:p-7"><CreditsPanel credits={credits} imageCost={config.imageCreditCost} videoCost={config.videoCreditCost} /></section>}
          {view === "admin" && role !== "admin" && <section className="glass rounded-3xl p-8 text-center"><ShieldAlert size={24} className="mx-auto text-amber" /><h2 className="mt-3 text-base font-semibold text-white">Administrator access required</h2><p className="mt-2 text-sm text-muted">This area is available only to authorized NEXORA administrators.</p></section>}
          {view === "admin" && role === "admin" && (
            <section className="glass-strong rounded-3xl p-5 sm:p-7">
              <AdminPanel users={adminUsers} busy={adminBusy} onSubmit={adjustCredits} />
              {adminMessage && <p className={cn("mt-4 rounded-xl border px-4 py-3 text-xs", adminMessage.includes("applied") ? "border-mint/25 bg-mint/10 text-mint" : "border-rose/25 bg-rose/10 text-rose")}>{adminMessage}</p>}
              <ModerationPanel />
            </section>
          )}

          <footer className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6 text-[10px] uppercase tracking-[0.16em] text-dim">
            <span className="font-display font-bold tracking-[0.22em] text-lime/80">NEXORA</span>
            <span>Real models. Real work. No placeholders.</span>
            <span>© {new Date().getFullYear()}</span>
          </footer>
        </div>
      </section>

      {confirmOpen && (
        <dialog open aria-modal="true" aria-labelledby="generation-review-title" onKeyDown={(event) => { if (event.key === "Escape") setConfirmOpen(false); }} className="generation-review fixed inset-0 z-[120] m-0 flex h-full w-full items-center justify-center border-0 bg-black/70 p-4 backdrop-blur-md">
          <section className="glass-strong max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto rounded-3xl p-5 shadow-2xl sm:p-7">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[9px] font-bold uppercase tracking-[.2em] text-lime">Review before submit</p>
                <h2 id="generation-review-title" className="mt-1 font-display text-xl font-semibold text-white">Confirm generation</h2>
              </div>
              <button type="button" autoFocus onClick={() => setConfirmOpen(false)} className="btn-ghost !p-2" aria-label="Close review"><X size={16}/></button>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <div className="rounded-xl border border-line bg-white/[.025] p-3"><p className="text-[9px] uppercase tracking-wider text-dim">Mode</p><p className="mt-1 text-sm font-medium text-white">{isVideo ? "Video" : "Image"}</p></div>
              <div className="rounded-xl border border-line bg-white/[.025] p-3"><p className="text-[9px] uppercase tracking-wider text-dim">Model</p><p className="mt-1 truncate text-sm font-medium text-white">{currentModel?.label || "Not selected"}</p></div>
              <div className="rounded-xl border border-line bg-white/[.025] p-3"><p className="text-[9px] uppercase tracking-wider text-dim">Output</p><p className="mt-1 text-sm font-medium text-white">{aspect} · {resolution}{isVideo ? ` · ${duration}s` : ""}</p></div>
              <div className="rounded-xl border border-lime/20 bg-lime/[.06] p-3"><p className="text-[9px] uppercase tracking-wider text-dim">Credits reserved</p><p className="mt-1 text-sm font-semibold text-lime">{cost} credits</p></div>
            </div>
            <div className="mt-3 max-h-36 overflow-y-auto rounded-xl border border-line bg-black/20 p-3 text-xs leading-relaxed text-white/75 whitespace-pre-wrap">{prompt.trim()}</div>
            <p className="mt-3 text-[10px] leading-relaxed text-muted">Credits are reserved when you submit. If the provider fails, NEXORA will refund the reservation according to the job status.</p>
            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" onClick={() => setConfirmOpen(false)} className="btn-secondary h-11 rounded-xl border border-line px-4 text-xs">Back to edit</button>
              <button type="button" onClick={() => void submitGeneration()} disabled={busy} className="btn-primary h-11 rounded-xl px-5 text-xs disabled:opacity-50">{busy ? <><LoaderCircle size={14} className="animate-spin"/> Submitting…</> : <>Confirm & generate <ArrowUpRight size={14}/></>}</button>
            </div>
          </section>
        </dialog>
      )}
      {gateOpen && (
        <SensitiveGate
          onCancel={() => setGateOpen(false)}
          onAccept={() => {
            setSensitiveConsent(true);
            setSensitive(true);
            setGateOpen(false);
            setMessage({ type: "info", text: "Sensitive mode enabled for this session. The consent is sent with every sensitive run." });
          }}
        />
      )}
    </main>
  );
}
