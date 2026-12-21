id="$1"; [ -s "$id.glb" ] && [ $(stat -c %s "$id.glb") -gt 2000 ] && exit 0
html=$(curl -s -A "Mozilla/5.0" "https://poly.pizza/m/$id")
u=$(echo "$html" | grep -o 'https://static.poly.pizza/[^"\\ &]*\.glb' | head -1)
t=$(echo "$html" | grep -o '<title[^>]*>[^<]*' | head -1 | sed 's/<title[^>]*>//')
[ -z "$u" ] && { echo "FAIL $id"; exit 0; }
curl -s -A "Mozilla/5.0" -o "$id.glb" "$u"
echo "$id | $t" >> credits2.txt
