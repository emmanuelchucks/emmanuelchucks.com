#!/usr/bin/env bash
# Encodes clips from scripts/clips.tsv into src/assets/clips (HEVC, H.264, first/last PNG frames).
# Pass clip names as arguments to re-encode a subset; override master root with CLIPS_ROOT.
set -euo pipefail
cd "$(dirname "$0")/.."
home="${CLIPS_ROOT:-../..}"
out=src/assets/clips
mkdir -p "$out"
want=("$@")

encode_one() {
  local name="$1" master="$2" width="$3" start="$4" speed="${5:-1}" audio="${6:-0}"
  local src="$home/$master"
  [[ -f "$src" ]] || { echo "missing master for $name: $src" >&2; return 1; }

  local probe_w probe_cs
  IFS=',' read -r probe_w probe_cs < <(
    ffprobe -v error -select_streams v:0 -show_entries stream=width,color_space -of csv=p=0 "$src"
  )
  local in_matrix="bt601"
  if [[ "$probe_cs" == "bt709" ]]; then
    in_matrix="bt709"
  fi

  local vf=""
  if [[ "$speed" != "1" ]]; then
    vf="setpts=PTS/$speed,"
  fi
  if [[ "$width" == "native" ]] || (( width >= probe_w )); then
    if [[ "$in_matrix" == "bt709" ]]; then
      vf="${vf}fps=30,format=yuv420p"
    else
      vf="${vf}scale=in_color_matrix=${in_matrix}:out_color_matrix=bt709,fps=30,format=yuv420p"
    fi
  else
    vf="${vf}scale=${width}:-2:flags=lanczos:in_color_matrix=${in_matrix}:out_color_matrix=bt709,fps=30,format=yuv420p"
  fi

  local audio_args=(-an)
  if [[ "$audio" == "1" ]]; then
    audio_args=(-c:a aac -b:a 96k)
  fi

  # Crisp UI text across every clip with minimal bytes:
  # - keyint=300 (10 s adaptive GOP, no forced 2 s I-frames since clips loop without a scrubber)
  #   cuts 25-40% of bytes, paying for higher resolution and sharper text.
  # - sao=0:deblock=-1,-1 keeps thin 1 px text strokes sharp in HEVC.
  # - cbqpoffs=-3:crqpoffs=-3 / chroma-qp-offset=-3 preserves colored UI text (orange, green, maroon)
  #   under 4:2:0 subsampling while keeping 100% hardware decode on every browser and phone.
  local hevc_crf=23 h264_crf=21
  if [[ "$name" == groqdictate-* || "$name" == datameter* || "$name" == terminal-call-* || "$name" == chat-web-* ]]; then
    hevc_crf=22
    h264_crf=20
  elif [[ "$name" == celebrant-find-* || "$name" == chat-big-emoji-* || "$name" == chat-hold-ios-* || "$name" == chat-holds-still-* ]]; then
    hevc_crf=25
    h264_crf=23
  fi

  local color_args=(-colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv)
  ffmpeg -nostdin -v error -y -ss "$start" -i "$src" -vf "$vf" "${audio_args[@]}" "${color_args[@]}" -movflags +faststart \
    -c:v libx265 -preset slow -crf "$hevc_crf" -tag:v hvc1 \
    -x265-params "keyint=300:sao=0:deblock=-1,-1:cbqpoffs=-3:crqpoffs=-3:colorprim=bt709:transfer=bt709:colormatrix=bt709:log-level=error" \
    "$out/$name.hevc.mp4"
  ffmpeg -nostdin -v error -y -ss "$start" -i "$src" -vf "$vf" "${audio_args[@]}" "${color_args[@]}" -movflags +faststart \
    -c:v libx264 -preset slow -crf "$h264_crf" -tune stillimage -g 300 \
    -x264-params "chroma-qp-offset=-3:colorprim=bt709:transfer=bt709:colormatrix=bt709" \
    "$out/$name.mp4"
  ffmpeg -nostdin -v error -y -i "$out/$name.mp4" -frames:v 1 -update 1 "$out/$name.first.png"
  ffmpeg -nostdin -v error -y -sseof -0.2 -i "$out/$name.mp4" -update 1 -frames:v 1 "$out/$name.last.png"
  echo "$name: $(stat -c %s "$out/$name.hevc.mp4") B hevc, $(stat -c %s "$out/$name.mp4") B h264"
}

export -f encode_one
export home out

jobs=()
while IFS=$'\t' read -r name master width start speed audio; do
  [[ -z "$name" || "$name" == \#* || "$name" == "name" ]] && continue
  speed="${speed:-1}"
  audio="${audio:-0}"
  if ((${#want[@]})) && [[ ! " ${want[*]} " == *" $name "* ]]; then continue; fi
  src="$home/$master"
  if [[ -f "$out/$name.mp4" && "$out/$name.mp4" -nt "$src" && "$out/$name.mp4" -nt "$0" && ${#want[@]} -eq 0 ]]; then continue; fi
  jobs+=("$name"$'\t'"$master"$'\t'"$width"$'\t'"$start"$'\t'"$speed"$'\t'"$audio")
done < scripts/clips.tsv

if ((${#jobs[@]} == 0)); then
  exit 0
fi

printf '%s\n' "${jobs[@]}" | xargs -P 6 -d '\n' -I {} bash -c 'IFS=$'\''\t'\'' read -r n m w s sp a <<< "$1"; encode_one "$n" "$m" "$w" "$s" "$sp" "$a"' _ {}
