extends Control

var graph: Dictionary = {}
var connected := false
const TEAL = Color("49e2cc")

func _ready() -> void:
	custom_minimum_size=Vector2(280,260)
	mouse_filter=Control.MOUSE_FILTER_IGNORE

func _draw() -> void:
	var bg=StyleBoxFlat.new()
	bg.bg_color=Color("09141e")
	bg.set_corner_radius_all(8)
	draw_style_box(bg,Rect2(Vector2.ZERO,size))
	var font=ThemeDB.fallback_font
	if not connected:
		draw_string(font,Vector2(24,62),"No live graph received",HORIZONTAL_ALIGNMENT_LEFT,-1,16,Color("f4b964"))
		draw_string(font,Vector2(24,90),"Start RUN_ROS.sh to observe nodes",HORIZONTAL_ALIGNMENT_LEFT,-1,12,Color("8aa2b8"))
		return
	var nodes: Array=graph.get("nodes",[])
	var mirrors=0
	for name_v in nodes:
		if str(name_v).ends_with("/status_mirror"):mirrors+=1
	var locations={
		"/skyforge_telemetry":Rect2(size.x/2-65,15,130,38),
		"mirrors":Rect2(10,110,135,42),
		"/skyforge_inspection_lab":Rect2(size.x-145,110,135,42),
		"/skyforge_experiments":Rect2(10,195,135,42),
		"/skyforge_graph_monitor":Rect2(size.x-145,195,135,42)}
	for edge in graph.get("edges",[]):
		if edge.get("topic","")!="/skyforge/fleet":continue
		if "/skyforge_telemetry" not in edge.get("publishers",[]):continue
		var subscribers: Array=edge.get("subscribers",[])
		for key in ["mirrors","/skyforge_inspection_lab"]:
			if (key=="mirrors" and mirrors>0) or key in subscribers:
				var a: Rect2=locations["/skyforge_telemetry"]
				var b: Rect2=locations[key]
				draw_line(Vector2(a.get_center().x,a.end.y),Vector2(b.get_center().x,b.position.y),TEAL,1.5,true)
				draw_circle(Vector2(b.get_center().x,b.position.y),3,TEAL)
	for key in locations:
		if key!="mirrors" and key not in nodes:continue
		if key=="mirrors" and mirrors==0:continue
		var rect: Rect2=locations[key]
		var style=StyleBoxFlat.new()
		style.bg_color=Color("18313e")
		style.border_color=TEAL
		style.set_border_width_all(1)
		style.set_corner_radius_all(6)
		draw_style_box(style,rect)
		var title=""
		match key:
			"/skyforge_telemetry":title="Telemetry"
			"mirrors":title="Status mirrors (%d)"%mirrors
			"/skyforge_inspection_lab":title="Inspection lab"
			"/skyforge_experiments":title="Experiment action"
			"/skyforge_graph_monitor":title="Graph observer"
		draw_string(font,rect.position+Vector2(8,25),title,HORIZONTAL_ALIGNMENT_LEFT,-1,12,Color("d8e9e9"))
	draw_string(font,Vector2(size.x/2-48,88),"/skyforge/fleet",HORIZONTAL_ALIGNMENT_LEFT,-1,11,Color("8aa2b8"))
