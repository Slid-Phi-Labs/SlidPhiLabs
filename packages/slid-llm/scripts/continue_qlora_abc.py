"""Continue QLoRA from an existing PEFT adapter on a new corpus (AgentBibleCodec / coding)."""
from __future__ import annotations
import argparse, json, os, sys
from pathlib import Path

SRC = Path(__file__).resolve().parents[1] / "src"
if str(SRC) not in sys.path:
    sys.path.insert(0, str(SRC))
from slid_llm.msaren import LockError, lock_records

def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--base-model", default=os.environ.get("SLID_LLM_BASE", "Qwen/Qwen2.5-7B-Instruct"))
    ap.add_argument("--adapter", type=Path, required=True)
    ap.add_argument("--corpus", type=Path, required=True)
    ap.add_argument("--out", type=Path, required=True)
    ap.add_argument("--epochs", type=float, default=2.0)
    ap.add_argument("--max-steps", type=int, default=300)
    ap.add_argument("--lr", type=float, default=1e-4)
    ap.add_argument("--max-seq-len", type=int, default=1024)
    args = ap.parse_args()

    rows = [json.loads(l) for l in args.corpus.read_text(encoding="utf-8").splitlines() if l.strip()]
    if not rows:
        raise SystemExit(f"empty corpus: {args.corpus}")
    try:
        lock = lock_records(rows)
    except LockError as exc:
        raise SystemExit(f"msaren lock refused the corpus: {exc}") from exc

    import torch
    from datasets import Dataset
    from peft import PeftModel, prepare_model_for_kbit_training
    from transformers import AutoModelForCausalLM, AutoTokenizer, BitsAndBytesConfig
    from trl import SFTConfig, SFTTrainer

    if not torch.cuda.is_available():
        raise SystemExit("CUDA required")

    bnb = BitsAndBytesConfig(
        load_in_4bit=True,
        bnb_4bit_quant_type="nf4",
        bnb_4bit_use_double_quant=True,
        bnb_4bit_compute_dtype=torch.bfloat16 if torch.cuda.is_bf16_supported() else torch.float16,
    )
    tok = AutoTokenizer.from_pretrained(args.base_model, use_fast=True)
    if tok.pad_token is None:
        tok.pad_token = tok.eos_token

    def render(example: dict) -> dict:
        msgs = example["messages"]
        # Ensure list[dict] with role/content only
        clean = [{"role": m["role"], "content": m["content"]} for m in msgs]
        try:
            text = tok.apply_chat_template(clean, tokenize=False, add_generation_prompt=False)
        except Exception:
            parts = [f"<|{m['role']}|>\n{m['content']}" for m in clean]
            parts.append("<|assistant|>\n")
            text = "\n".join(parts)
        return {"text": text}

    ds = Dataset.from_list(rows).map(render, remove_columns=[c for c in rows[0].keys() if c != "text"])

    base = AutoModelForCausalLM.from_pretrained(
        args.base_model,
        quantization_config=bnb,
        device_map="auto",
        torch_dtype=torch.bfloat16 if torch.cuda.is_bf16_supported() else torch.float16,
    )
    base = prepare_model_for_kbit_training(base)
    model = PeftModel.from_pretrained(base, str(args.adapter), is_trainable=True)

    args.out.mkdir(parents=True, exist_ok=True)
    cfg = SFTConfig(
        output_dir=str(args.out),
        num_train_epochs=args.epochs,
        max_steps=args.max_steps,
        per_device_train_batch_size=1,
        gradient_accumulation_steps=8,
        learning_rate=args.lr,
        logging_steps=5,
        save_steps=max(args.max_steps // 2, 50),
        bf16=torch.cuda.is_bf16_supported(),
        fp16=not torch.cuda.is_bf16_supported(),
        max_length=args.max_seq_len,
        report_to=[],
        dataset_text_field="text",
    )
    trainer = SFTTrainer(model=model, args=cfg, train_dataset=ds, processing_class=tok)
    trainer.train()
    trainer.model.save_pretrained(args.out)
    tok.save_pretrained(args.out)
    meta = {
        "base_model": args.base_model,
        "parent_adapter": str(args.adapter),
        "corpus": str(args.corpus),
        "max_steps": args.max_steps,
        "epochs": args.epochs,
        "records": len(rows),
        "teach": "AgentBibleCodec-coding",
        "msaren_lock": lock,
    }
    (args.out / "slid_llm_train.json").write_text(json.dumps(meta, indent=2), encoding="utf-8")
    print(f"adapter saved -> {args.out}")
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
