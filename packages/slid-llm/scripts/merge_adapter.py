"""Merge a PEFT/QLoRA adapter into Qwen2.5-7B-Instruct full HF weights."""
from __future__ import annotations

import argparse
import json
import os
from pathlib import Path


def main() -> int:
    ap = argparse.ArgumentParser(description="Merge PEFT adapter into base HF weights")
    ap.add_argument(
        "--base-model",
        default=os.environ.get("SLID_LLM_BASE", "Qwen/Qwen2.5-7B-Instruct"),
    )
    ap.add_argument("--adapter", type=Path, required=True)
    ap.add_argument("--out", type=Path, required=True)
    args = ap.parse_args()

    import torch
    from peft import PeftModel
    from transformers import AutoModelForCausalLM, AutoTokenizer

    # Full 7B bf16 + PEFT often exceeds 12GB laptop VRAM; merge on CPU.
    dtype = torch.float16
    print(f"loading base {args.base_model} dtype={dtype} device=cpu")
    tok = AutoTokenizer.from_pretrained(args.base_model, use_fast=True)
    base = AutoModelForCausalLM.from_pretrained(
        args.base_model,
        torch_dtype=dtype,
        device_map="cpu",
        low_cpu_mem_usage=True,
    )
    print(f"loading adapter {args.adapter}")
    model = PeftModel.from_pretrained(base, str(args.adapter))
    print("merge_and_unload...")
    merged = model.merge_and_unload()
    args.out.mkdir(parents=True, exist_ok=True)
    # Free PEFT wrapper before save
    del model
    del base
    print(f"saving -> {args.out}")
    merged.save_pretrained(args.out, safe_serialization=True)
    tok.save_pretrained(args.out)
    # Ensure tokenizer files llama.cpp convert expects
    meta = {
        "base_model": args.base_model,
        "adapter": str(args.adapter.resolve()),
        "out": str(args.out.resolve()),
        "system_prompt_note": "Ollama SYSTEM still applied from Modelfile at create time",
    }
    train_meta = args.adapter / "slid_llm_train.json"
    if train_meta.is_file():
        meta["train"] = json.loads(train_meta.read_text(encoding="utf-8"))
    (args.out / "slid_llm_merge.json").write_text(json.dumps(meta, indent=2), encoding="utf-8")
    print("done")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
