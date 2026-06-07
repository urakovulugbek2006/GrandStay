#!/usr/bin/env bash
# HotelOS — LOCAL seed script
# Populates a freshly-running local stack with realistic demo data:
# staff, rooms, guest accounts, the room-service menu, and a handful of
# guest bookings (active / upcoming / cancelled) plus a room-service order,
# so the customer UI shows real data immediately.
#
# Prerequisites: the full stack is running locally (see SETUP.md) and the
# Identity service has seeded the default manager (manager@grandstay.com).
#
# Usage:  bash seed-local.sh           (defaults to http://localhost:5000)
#         BASE=http://localhost:5000 bash seed-local.sh

set -uo pipefail

BASE="${BASE:-http://localhost:5000}"
MANAGER_EMAIL="manager@grandstay.com"
MANAGER_PASS="Manager@2026"
GUEST_PASS="Guest@2026"
STAFF_PASS="Staff@2026"

log()  { echo "";   echo "▶ $*"; }
ok()   { echo "  ✓ $*"; }
fail() { echo "  ✗ $*" >&2; }

# JSON field extractor (portable, no jq dependency)
jget() { python3 -c "import sys,json;
try:
    d=json.load(sys.stdin); print(d$1)
except Exception:
    print('')"; }

# Portable ISO timestamps (works on Linux & macOS via python3)
iso() { python3 -c "import sys,datetime as dt; print((dt.datetime.now(dt.timezone.utc)+dt.timedelta(days=int(sys.argv[1]))).strftime('%Y-%m-%dT14:00:00Z'))" "$1"; }

post() { curl -s -X POST "$BASE$1" -H "Content-Type: application/json" -H "Authorization: Bearer ${TOKEN:-}" -d "$2"; }
posttok() { curl -s -X POST "$BASE$1" -H "Content-Type: application/json" -H "Authorization: Bearer $3" -d "$2"; }

login() { # email pass -> echoes token
  curl -s -X POST "$BASE/api/auth/login" -H "Content-Type: application/json" \
    -d "{\"email\":\"$1\",\"password\":\"$2\"}" | jget "['token']"
}

# ─── 0. Wait for gateway / identity to be ready ───────────────────────────────
log "Waiting for the API gateway at $BASE …"
TOKEN=""
for i in $(seq 1 30); do
  TOKEN=$(login "$MANAGER_EMAIL" "$MANAGER_PASS")
  if [ -n "$TOKEN" ]; then break; fi
  sleep 2
done
if [ -z "$TOKEN" ]; then
  fail "Could not log in as manager. Is the stack running and the default manager seeded?"
  fail "Check that the Identity service started in Development and created manager@grandstay.com."
  exit 1
fi
MANAGER_TOKEN="$TOKEN"
ok "Manager logged in."

# ─── 1. Staff ─────────────────────────────────────────────────────────────────
log "Creating staff accounts (password: $STAFF_PASS)…"
create_staff() { # email role first last phone dept title
  local body
  body=$(python3 -c "import json,sys;
print(json.dumps({'email':sys.argv[1],'password':sys.argv[2],'role':sys.argv[3],
'profile':{'firstName':sys.argv[4],'lastName':sys.argv[5],'phone':sys.argv[6],
'department':sys.argv[7],'jobTitle':sys.argv[8],'hireDate':'2023-01-10T00:00:00Z',
'emergencyContactName':'Front Desk','emergencyContactPhone':'+1-555-0000'}}))" \
    "$1" "$STAFF_PASS" "$2" "$3" "$4" "$5" "$6" "$7")
  local res; res=$(posttok "/api/users/staff" "$body" "$MANAGER_TOKEN")
  if echo "$res" | grep -qi '"id"'; then ok "$2: $3 $4"; else fail "$3 $4 — ${res:-skipped (may already exist)}"; fi
}
create_staff "emma.taylor@grandstay.com"  "Receptionist"     "Emma"   "Taylor"   "+1-555-0101" "Front Office" "Receptionist"
create_staff "carlos.rivera@grandstay.com" "CleaningStaff"   "Carlos" "Rivera"   "+1-555-0102" "Housekeeping" "Room Attendant"
create_staff "priya.sharma@grandstay.com"  "KitchenStaff"    "Priya"  "Sharma"   "+1-555-0103" "Kitchen"      "Chef de Partie"
create_staff "tom.anderson@grandstay.com"  "MaintenanceStaff" "Tom"   "Anderson" "+1-555-0104" "Engineering"  "Technician"

# ─── 2. Rooms ─────────────────────────────────────────────────────────────────
log "Creating rooms…"
declare -A ROOM_ID
create_room() { # num floor style price cap desc
  local body="{\"roomNumber\":\"$1\",\"floor\":$2,\"style\":\"$3\",\"pricePerNight\":$4,\"capacity\":$5,\"isSmokingAllowed\":false,\"description\":\"$6\"}"
  local res; res=$(posttok "/api/rooms" "$body" "$MANAGER_TOKEN")
  local id; id=$(echo "$res" | jget "['id']")
  if [ -n "$id" ]; then ROOM_ID[$1]="$id"; ok "Room $1 ($3, \$$4)"; else fail "Room $1 — ${res:-skipped}"; fi
}
create_room "101" 1 "Standard"      129 2 "Cosy city-view king room with rain shower and 32-inch smart TV."
create_room "102" 1 "Standard"      129 2 "Peaceful garden-facing room with plush king bed and coffee machine."
create_room "103" 1 "Standard"      139 2 "Corner standard room bathed in natural light with premium bedding."
create_room "104" 1 "Standard"      129 2 "Quiet interior standard room — perfect for light sleepers."
create_room "201" 2 "Deluxe"        179 2 "Spacious deluxe room with king bed, soaking tub, and mini bar."
create_room "202" 2 "Deluxe"        189 2 "Garden-view deluxe room with Nespresso station and lounge sofa."
create_room "203" 2 "Deluxe"        179 3 "Bright deluxe room with 55-inch TV and panoramic city view."
create_room "301" 3 "FamilySuite"   249 4 "Two king beds, full kitchenette, living area, and private balcony."
create_room "302" 3 "FamilySuite"   269 5 "Extra-large family suite with jacuzzi, bunk corner, and 65-inch TV."
create_room "401" 4 "BusinessSuite" 299 2 "Executive suite with dedicated work desk, printer access, express check-in."
create_room "402" 4 "BusinessSuite" 329 2 "Corner business suite with meeting area, butler service, and fibre WiFi."

# ─── 3. Guests ────────────────────────────────────────────────────────────────
log "Creating guest accounts (password: $GUEST_PASS)…"
create_guest() { # email first last phone
  local body="{\"email\":\"$1\",\"password\":\"$GUEST_PASS\",\"firstName\":\"$2\",\"lastName\":\"$3\",\"phone\":\"$4\"}"
  local res; res=$(posttok "/api/users/client" "$body" "$MANAGER_TOKEN")
  if echo "$res" | grep -qi '"id"\|"email"'; then ok "Guest: $2 $3"; else fail "$2 $3 — ${res:-skipped}"; fi
}
create_guest "sophia.williams@example.com" "Sophia" "Williams"  "+44-20-1234-5678"
create_guest "marco.delgado@example.com"   "Marco"  "Delgado"   "+34-91-234-5678"
create_guest "aiko.tanaka@example.com"     "Aiko"   "Tanaka"    "+81-3-1234-5678"
create_guest "james.chen@example.com"      "James"  "Chen"      "+1-415-555-0201"
create_guest "fatima.al-rashid@example.com" "Fatima" "Al-Rashid" "+971-50-123-4567"

# ─── 4. Menu ──────────────────────────────────────────────────────────────────
log "Creating menu items…"
declare -A MENU_ID
add_menu() { # name desc price cat
  local body; body=$(python3 -c "import json,sys; print(json.dumps({'name':sys.argv[1],'description':sys.argv[2],'price':float(sys.argv[3]),'category':sys.argv[4]}))" "$1" "$2" "$3" "$4")
  local res; res=$(posttok "/api/menu" "$body" "$MANAGER_TOKEN")
  local id; id=$(echo "$res" | jget "['id']")
  if [ -n "$id" ]; then MENU_ID["$1"]="$id"; ok "$4: $1 (\$$3)"; else fail "$1 — ${res:-skipped}"; fi
}
add_menu "Grand Breakfast Platter" "Eggs, bacon, grilled tomato, mushrooms, toast and fresh juice" 18.00 "Breakfast"
add_menu "Avocado Toast"           "Sourdough, smashed avocado, poached eggs, chilli flakes"        14.00 "Breakfast"
add_menu "Continental Basket"      "Pastries, yoghurt, seasonal fruit, coffee or tea"               12.00 "Breakfast"
add_menu "American Pancakes"       "Stack of three buttermilk pancakes with maple syrup and berries" 13.00 "Breakfast"
add_menu "Grilled Salmon"          "Pan-seared salmon, asparagus, lemon butter sauce, new potatoes" 28.00 "Mains"
add_menu "Ribeye Steak 250g"       "Dry-aged ribeye with truffle fries, rocket salad, peppercorn sauce" 42.00 "Mains"
add_menu "Margherita Pizza"        "San Marzano tomato, buffalo mozzarella, fresh basil, olive oil"  18.00 "Mains"
add_menu "Chicken Caesar Salad"    "Grilled chicken, romaine, parmesan crisp, anchovy Caesar dressing" 16.00 "Mains"
add_menu "Mushroom Risotto"        "Wild mushroom, arborio rice, parmesan, truffle oil, microherbs"  20.00 "Mains"
add_menu "Club Sandwich"           "Triple-decker chicken, bacon, egg, tomato, lettuce on sourdough" 15.00 "Mains"
add_menu "Dark Chocolate Fondant"  "Warm chocolate cake, vanilla bean ice cream, raspberry coulis"   11.00 "Desserts"
add_menu "Creme Brulee"            "Classic vanilla custard with caramelised sugar crust"             9.00 "Desserts"
add_menu "Seasonal Fruit Plate"    "Chef's selection of fresh seasonal fruit with mint and honey"     8.00 "Desserts"
add_menu "Fresh Juice Selection"   "Orange, apple, mango or grapefruit — freshly squeezed"            6.00 "Drinks"
add_menu "Specialty Coffee"        "Espresso, cappuccino, flat white or latte — single origin beans"  5.00 "Drinks"
add_menu "Still or Sparkling Water" "500ml mineral water"                                             4.00 "Drinks"
add_menu "Soft Drinks"             "Coca-Cola, Diet Coke, Sprite, or Ginger Ale"                      4.00 "Drinks"

# ─── 5. Bookings (so the customer UI shows real trips) ────────────────────────
log "Creating guest bookings…"

book() { # guest_token roomId checkIn checkOut -> echoes bookingId
  local body="{\"roomId\":\"$2\",\"checkIn\":\"$3\",\"checkOut\":\"$4\"}"
  posttok "/api/bookings" "$body" "$1" | jget "['id']"
}
confirm() { posttok "/api/bookings/$1/confirm" "" "$2" >/dev/null; }      # any auth
checkin() { posttok "/api/bookings/$1/checkin" "" "$MANAGER_TOKEN" >/dev/null; } # staff
cancel()  { posttok "/api/bookings/$1/cancel"  "" "$2" >/dev/null; }

SOPHIA_TOKEN=$(login "sophia.williams@example.com" "$GUEST_PASS")
JAMES_TOKEN=$(login "james.chen@example.com" "$GUEST_PASS")
MARCO_TOKEN=$(login "marco.delgado@example.com" "$GUEST_PASS")

# Sophia — an ACTIVE stay (checked in) so she can order room service
if [ -n "$SOPHIA_TOKEN" ] && [ -n "${ROOM_ID[101]:-}" ]; then
  B1=$(book "$SOPHIA_TOKEN" "${ROOM_ID[101]}" "$(iso -1)" "$(iso 2)")
  if [ -n "$B1" ]; then
    confirm "$B1" "$SOPHIA_TOKEN"; checkin "$B1"
    ok "Sophia — active stay in room 101 (booking $B1)"
    # a room-service order on the active stay
    if [ -n "${MENU_ID[Grand Breakfast Platter]:-}" ]; then
      ORDER=$(python3 -c "import json,sys; print(json.dumps({'bookingId':sys.argv[1],'roomId':sys.argv[2],
'items':[{'menuItemId':sys.argv[3],'quantity':1},{'menuItemId':sys.argv[4],'quantity':2}]}))" \
        "$B1" "${ROOM_ID[101]}" "${MENU_ID[Grand Breakfast Platter]}" "${MENU_ID[Specialty Coffee]}")
      if posttok "/api/orders" "$ORDER" "$SOPHIA_TOKEN" | grep -qi '"id"'; then
        ok "Sophia — room-service order placed"
      else fail "Sophia order — skipped"; fi
    fi
  fi
fi

# Sophia — an UPCOMING confirmed booking
if [ -n "$SOPHIA_TOKEN" ] && [ -n "${ROOM_ID[201]:-}" ]; then
  B2=$(book "$SOPHIA_TOKEN" "${ROOM_ID[201]}" "$(iso 14)" "$(iso 17)")
  if [ -n "$B2" ]; then confirm "$B2" "$SOPHIA_TOKEN"; ok "Sophia — upcoming stay in room 201"; fi
fi

# Marco — an UPCOMING confirmed booking
if [ -n "$MARCO_TOKEN" ] && [ -n "${ROOM_ID[301]:-}" ]; then
  B3=$(book "$MARCO_TOKEN" "${ROOM_ID[301]}" "$(iso 30)" "$(iso 33)")
  if [ -n "$B3" ]; then confirm "$B3" "$MARCO_TOKEN"; ok "Marco — upcoming family suite (301)"; fi
fi

# James — a CANCELLED booking (shows the cancelled state in the UI)
if [ -n "$JAMES_TOKEN" ] && [ -n "${ROOM_ID[202]:-}" ]; then
  B4=$(book "$JAMES_TOKEN" "${ROOM_ID[202]}" "$(iso 10)" "$(iso 12)")
  if [ -n "$B4" ]; then cancel "$B4" "$JAMES_TOKEN"; ok "James — cancelled booking (202)"; fi
fi

# ─── Summary ──────────────────────────────────────────────────────────────────
cat <<EOF

════════════════════════════════════════════════════════════
  Seed complete!
════════════════════════════════════════════════════════════

Manager (staff portal at /login)
  manager@grandstay.com  /  Manager@2026

Staff (password: $STAFF_PASS)
  emma.taylor@grandstay.com    (Reception)
  carlos.rivera@grandstay.com  (Housekeeping)
  priya.sharma@grandstay.com   (Kitchen)
  tom.anderson@grandstay.com   (Maintenance)

Guests — customer site at /guest  (password: $GUEST_PASS)
  sophia.williams@example.com  ← has an ACTIVE stay + room-service order, and an upcoming trip
  marco.delgado@example.com    ← has an upcoming trip
  james.chen@example.com       ← has a cancelled booking
  aiko.tanaka@example.com
  fatima.al-rashid@example.com

Rooms: 101–104 Standard, 201–203 Deluxe, 301–302 Family Suite, 401–402 Business Suite
Menu : 17 items across Breakfast, Mains, Desserts, Drinks

Sign in as Sophia at  /guest/login  to see "My Trips" populated.
EOF
