#!/usr/bin/env bash
# Runs isolated Haiku participants in parallel. Each gets its own folder holding only the slide material.
set -euo pipefail
cd "$(dirname "$0")/study"
personas=(
  "impatient_undergrad|A 19-year-old CS undergrad with a short attention span. You get bored fast, hate slow slides, and you want to know why you should care in the first 30 seconds."
  "pl_professor|A skeptical programming-languages professor. You care about grammar, ambiguity, edge cases, error semantics, and how this compares to JSON, YAML, TOML, S-expressions. You notice hand-waving."
  "advisor|A senior faculty advisor sitting in on a student's talk. You care about motivation, the core idea, whether the talk is well structured, and whether the claims are justified. You dislike clutter."
  "grad_student|A careful second-year PhD student in HCI who wants to actually use this tomorrow. You try to learn every rule precisely."
  "linguist|A linguistics professor interested in formal languages and notation design, but not a programmer. Code-heavy slides lose you unless the idea is clear."
  "yaml_engineer|A tired DevOps engineer who writes YAML all day and has been burned by YAML's whitespace and type coercion. You are hopeful but suspicious."
)
for entry in "${personas[@]}"; do
  name="${entry%%|*}"; persona="${entry#*|}"
  mkdir -p "p_$name" && cp material/* "p_$name/"
  prompt="$(sed "s|{persona}|$persona|" ../study_appendix_prompt.md)"
  ( cd "p_$name" && claude -p "$prompt" --model haiku --allowedTools "Read" --disallowedTools "Bash,Glob,Grep,Edit,Write,WebSearch,WebFetch,Agent" 2>&1 | tee "../result_$name.txt" ) &
done
wait
echo "all participants done"
