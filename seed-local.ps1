$Base = "http://localhost:5000"
function Api($m,$p,$b,$t){ $h=@{}; if($t){$h["Authorization"]="Bearer $t"}; $a=@{Method=$m;Uri="$Base$p";Headers=$h;ContentType="application/json"}; if($b){$a["Body"]=($b|ConvertTo-Json -Depth 8)}; Invoke-RestMethod @a }
function Login($e,$pw){ try{ (Api "POST" "/api/auth/login" @{email=$e;password=$pw} $null).token }catch{ $null } }
function Iso($d){ (Get-Date).ToUniversalTime().AddDays($d).ToString("yyyy-MM-ddT14:00:00Z") }

$mgr = Login "manager@grandstay.com" "Manager@2026"
if(-not $mgr){ Write-Host "Manager login failed - is the whole stack running?" -ForegroundColor Red; return }
Write-Host "Manager logged in" -ForegroundColor Green

$staff = @(
 @("emma.taylor@grandstay.com","Receptionist","Emma","Taylor","+1-555-0101","Front Office","Receptionist"),
 @("carlos.rivera@grandstay.com","CleaningStaff","Carlos","Rivera","+1-555-0102","Housekeeping","Room Attendant"),
 @("priya.sharma@grandstay.com","KitchenStaff","Priya","Sharma","+1-555-0103","Kitchen","Chef de Partie"),
 @("tom.anderson@grandstay.com","MaintenanceStaff","Tom","Anderson","+1-555-0104","Engineering","Technician") )
foreach($s in $staff){ try{ Api "POST" "/api/users/staff" @{email=$s[0];password="Staff@2026";role=$s[1];profile=@{firstName=$s[2];lastName=$s[3];phone=$s[4];department=$s[5];jobTitle=$s[6];hireDate="2023-01-10T00:00:00Z";emergencyContactName="Front Desk";emergencyContactPhone="+1-555-0000"}} $mgr | Out-Null; Write-Host "  staff: $($s[2]) $($s[3])" -ForegroundColor Green }catch{ Write-Host "  staff $($s[2]) skipped" -ForegroundColor DarkYellow } }

$rooms = @(
 @("101",1,"Standard",129,2,"Cosy city-view king room with rain shower and smart TV."),
 @("102",1,"Standard",129,2,"Garden-facing room with plush king bed and coffee machine."),
 @("103",1,"Standard",139,2,"Corner standard room with natural light and premium bedding."),
 @("104",1,"Standard",129,2,"Quiet interior standard room for light sleepers."),
 @("201",2,"Deluxe",179,2,"Spacious deluxe room with king bed, soaking tub, and mini bar."),
 @("202",2,"Deluxe",189,2,"Garden-view deluxe room with Nespresso station and lounge sofa."),
 @("203",2,"Deluxe",179,3,"Bright deluxe room with 55-inch TV and panoramic city view."),
 @("301",3,"FamilySuite",249,4,"Two king beds, kitchenette, living area, and private balcony."),
 @("302",3,"FamilySuite",269,5,"Extra-large family suite with jacuzzi and 65-inch TV."),
 @("401",4,"BusinessSuite",299,2,"Executive suite with work desk and express check-in."),
 @("402",4,"BusinessSuite",329,2,"Corner business suite with meeting area and fibre WiFi.") )
$RoomId = @{}
foreach($r in $rooms){ try{ $x=Api "POST" "/api/rooms" @{roomNumber=$r[0];floor=$r[1];style=$r[2];pricePerNight=$r[3];capacity=$r[4];isSmokingAllowed=$false;description=$r[5]} $mgr; $RoomId[$r[0]]=$x.id; Write-Host "  room $($r[0]) ($($r[2]))" -ForegroundColor Green }catch{ Write-Host "  room $($r[0]) skipped" -ForegroundColor DarkYellow } }

$guests = @(
 @("sophia.williams@example.com","Sophia","Williams","+44-20-1234-5678"),
 @("marco.delgado@example.com","Marco","Delgado","+34-91-234-5678"),
 @("aiko.tanaka@example.com","Aiko","Tanaka","+81-3-1234-5678"),
 @("james.chen@example.com","James","Chen","+1-415-555-0201"),
 @("fatima.al-rashid@example.com","Fatima","Al-Rashid","+971-50-123-4567") )
foreach($g in $guests){ try{ Api "POST" "/api/users/client" @{email=$g[0];password="Guest@2026";firstName=$g[1];lastName=$g[2];phone=$g[3]} $mgr | Out-Null; Write-Host "  guest: $($g[1]) $($g[2])" -ForegroundColor Green }catch{ Write-Host "  guest $($g[1]) skipped" -ForegroundColor DarkYellow } }

$menu = @(
 @("Grand Breakfast Platter","Eggs, bacon, tomato, mushrooms, toast and juice",18.0,"Breakfast"),
 @("Avocado Toast","Sourdough, smashed avocado, poached eggs, chilli",14.0,"Breakfast"),
 @("Continental Basket","Pastries, yoghurt, seasonal fruit, coffee or tea",12.0,"Breakfast"),
 @("American Pancakes","Three buttermilk pancakes with maple syrup and berries",13.0,"Breakfast"),
 @("Grilled Salmon","Salmon, asparagus, lemon butter sauce, new potatoes",28.0,"Mains"),
 @("Ribeye Steak 250g","Dry-aged ribeye with truffle fries and peppercorn sauce",42.0,"Mains"),
 @("Margherita Pizza","San Marzano tomato, buffalo mozzarella, basil",18.0,"Mains"),
 @("Chicken Caesar Salad","Grilled chicken, romaine, parmesan, Caesar dressing",16.0,"Mains"),
 @("Mushroom Risotto","Wild mushroom, arborio rice, parmesan, truffle oil",20.0,"Mains"),
 @("Club Sandwich","Chicken, bacon, egg, tomato, lettuce on sourdough",15.0,"Mains"),
 @("Dark Chocolate Fondant","Warm chocolate cake, vanilla ice cream, raspberry",11.0,"Desserts"),
 @("Creme Brulee","Vanilla custard with caramelised sugar crust",9.0,"Desserts"),
 @("Seasonal Fruit Plate","Fresh seasonal fruit with mint and honey",8.0,"Desserts"),
 @("Fresh Juice Selection","Orange, apple, mango or grapefruit",6.0,"Drinks"),
 @("Specialty Coffee","Espresso, cappuccino, flat white or latte",5.0,"Drinks"),
 @("Still or Sparkling Water","500ml mineral water",4.0,"Drinks"),
 @("Soft Drinks","Coca-Cola, Diet Coke, Sprite or Ginger Ale",4.0,"Drinks") )
$MenuId = @{}
foreach($mi in $menu){ try{ $x=Api "POST" "/api/menu" @{name=$mi[0];description=$mi[1];price=$mi[2];category=$mi[3]} $mgr; $MenuId[$mi[0]]=$x.id; Write-Host "  menu: $($mi[0])" -ForegroundColor Green }catch{ Write-Host "  menu $($mi[0]) skipped" -ForegroundColor DarkYellow } }

$Sophia = Login "sophia.williams@example.com" "Guest@2026"
$Marco  = Login "marco.delgado@example.com" "Guest@2026"
$James  = Login "james.chen@example.com" "Guest@2026"
function Book($t,$rid,$ci,$co){ (Api "POST" "/api/bookings" @{roomId=$rid;checkIn=$ci;checkOut=$co} $t).id }

try{ $b1=Book $Sophia $RoomId["101"] (Iso -1) (Iso 2); Api "POST" "/api/bookings/$b1/confirm" $null $Sophia | Out-Null; Api "POST" "/api/bookings/$b1/checkin" $null $mgr | Out-Null; Write-Host "  Sophia active stay (101)" -ForegroundColor Green; Api "POST" "/api/orders" @{bookingId=$b1;roomId=$RoomId["101"];items=@(@{menuItemId=$MenuId["Grand Breakfast Platter"];quantity=1},@{menuItemId=$MenuId["Specialty Coffee"];quantity=2})} $Sophia | Out-Null; Write-Host "  Sophia room-service order" -ForegroundColor Green }catch{ Write-Host "  Sophia active stay skipped" -ForegroundColor DarkYellow }
try{ $b2=Book $Sophia $RoomId["201"] (Iso 14) (Iso 17); Api "POST" "/api/bookings/$b2/confirm" $null $Sophia | Out-Null; Write-Host "  Sophia upcoming (201)" -ForegroundColor Green }catch{ Write-Host "  Sophia upcoming skipped" -ForegroundColor DarkYellow }
try{ $b3=Book $Marco $RoomId["301"] (Iso 30) (Iso 33); Api "POST" "/api/bookings/$b3/confirm" $null $Marco | Out-Null; Write-Host "  Marco upcoming (301)" -ForegroundColor Green }catch{ Write-Host "  Marco upcoming skipped" -ForegroundColor DarkYellow }
try{ $b4=Book $James $RoomId["202"] (Iso 10) (Iso 12); Api "POST" "/api/bookings/$b4/cancel" $null $James | Out-Null; Write-Host "  James cancelled (202)" -ForegroundColor Green }catch{ Write-Host "  James cancelled skipped" -ForegroundColor DarkYellow }

Write-Host "`nSeed complete. Sign in at /guest/login as sophia.williams@example.com / Guest@2026" -ForegroundColor Cyan