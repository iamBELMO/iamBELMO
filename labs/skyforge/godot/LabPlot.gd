extends Control

var data: Dictionary = {}
var kind := "clusters"
var phase := 0.0
var selected := 0
var agents: Array = []
const CYAN = Color("49e2cc")
const MUTED = Color("7893a7")

func _ready() -> void:
	custom_minimum_size = Vector2(280,170)
	mouse_filter = Control.MOUSE_FILTER_IGNORE

func _draw() -> void:
	draw_style_box(_background(), Rect2(Vector2.ZERO,size))
	var box := Rect2(18,18,size.x-36,size.y-36)
	for i in range(1,6):
		var x := box.position.x+box.size.x*i/6.0
		var y := box.position.y+box.size.y*i/6.0
		draw_line(Vector2(x,box.position.y),Vector2(x,box.end.y),Color("223747"))
		draw_line(Vector2(box.position.x,y),Vector2(box.end.x,y),Color("223747"))
	if kind == "clusters" and data.has("dbscan"):
		var cs := [Color("49e2cc"),Color("f7b85d"),Color("6a9eff")]
		var d: Dictionary = data.dbscan
		for i in range(d.points.size()):
			var p: Array = d.points[i]
			var v := Vector2(box.position.x+(float(p[0])+90)/180*box.size.x,box.end.y-(float(p[1])+90)/180*box.size.y)
			var index := int(d.labels[i])
			draw_circle(v,4,cs[index%3] if index>=0 else Color("f46c80"))
	elif kind == "readings" and data.has("anomaly"):
		var values: Array = data.anomaly.readings
		var pts := PackedVector2Array()
		for i in range(values.size()):
			var v := Vector2(box.position.x+box.size.x*i/(values.size()-1),box.end.y-(float(values[i])-5)/30*box.size.y)
			pts.append(v)
			if i in data.anomaly.indices:
				draw_circle(v,5,Color("f46c80"))
		draw_polyline(pts,CYAN,1.5,true)
	elif kind == "map":
		for i in range(agents.size()):
			var a: Dictionary = agents[i]
			var p := Vector2(box.position.x+(float(a.x)+2000)/4000*box.size.x,box.position.y+(float(a.z)+2000)/4000*box.size.y)
			draw_circle(p,3,CYAN if a.state!="UNAVAILABLE" else Color("f46c80"))
			if i==selected:
				draw_arc(p,7,0,TAU,18,Color.WHITE,1.5,true)

func _background() -> StyleBoxFlat:
	var b := StyleBoxFlat.new()
	b.bg_color=Color("0a1621")
	b.set_corner_radius_all(8)
	return b
