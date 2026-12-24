extends Node3D

const Plot = preload("res://LabPlot.gd")
const Graph = preload("res://RosGraph.gd")
const CYAN = Color("49e2cc")
const AMBER = Color("f4b964")
const INK = Color("0a1420")
const MUTED = Color("8aa2b8")
var rng := RandomNumberGenerator.new()
var mats: Dictionary = {}
var agents: Array = []
var sites: Array[Vector3] = [Vector3(-950,14,-610),Vector3(700,14,-680),Vector3(-620,14,130),Vector3(1030,14,230),Vector3(-920,14,870),Vector3(650,14,1020)]
var site_names := ["MILL VILLAGE","UPPER CLINIC","WEST SCHOOL","FERRY LANDING","ORCHARD CAMP","EAST SHELTER"]
var board := []
var ticket_picker: OptionButton
var ticket_status: Label
var missions := ["Survey flooded roofs","Inspect shelter access","Deliver first-aid kit"]
var selected := 0
var elapsed := 0.0
var started := false
var paused := false
var time_scale := 1.0
var completed := 0
var event_id := 0
var events: Array = []
var fault_count := 0
var yaw := 0.72
var pitch := 0.60
var distance := 330.0
var center := Vector3(0,2,0)
var camera_mode := "overview"
var night := false
var show_links := false
var show_labels := true
var show_trails := true
var api_connected := false
var ros_connected := false
var lab: Dictionary = {}
var ros_info: Dictionary = {}
var api_url := "http://127.0.0.1:8877"
var request_busy := false
var request_accum := 0.0
var ui_accum := 0.0
var snapshot_count := 0
var camera: Camera3D
var sensor_camera: Camera3D
var sensor_view: SubViewport
var sun: DirectionalLight3D
var env: Environment
var path_root: Node3D
var link_mesh: MeshInstance3D
var request: HTTPRequest
var aux_request: HTTPRequest
var ui: Control
var tabs: TabContainer
var title_status: Label
var metric_labels: Array = []
var selected_label: Label
var log_text: RichTextLabel
var ros_text: RichTextLabel
var lab_text: RichTextLabel
var fleet_buttons: Array = []
var mini_plot: Control
var cluster_plot: Control
var anomaly_plot: Control
var bottom: Label
var seed_input: SpinBox
var trials_input: SpinBox
var feed_label: Label
var pause_button: Button
var label_root: Node3D
var ros_graph: Control
var camera_stats: Dictionary = {}
var previous_luma := PackedFloat32Array()
var previous_camera := -1
var camera_accum := 0.0

func _ready() -> void:
	rng.seed=42
	for arg in OS.get_cmdline_user_args():
		if arg.begins_with("--api="): api_url=arg.substr(6)
	_build_world()
	_build_agents()
	var desk=preload("res://RescueLeader.gd").new()
	desk.name="DispatchDesk"
	agents[0].node.add_child(desk)
	desk.assigned.connect(_log)
	agents[0].role="RESCUE LEADER"
	agents[0].label.text="D01  /  COMMAND"
	agents[0].node.scale=Vector3.ONE*1.4
	box(agents[0].node,Vector3(0,.65,0),Vector3(1.5,.22,1.6),material("f4ad47",.4))
	_prepare_board()
	_build_ui()
	request=HTTPRequest.new()
	request.timeout=10
	request.use_threads=true
	add_child(request)
	request.request_completed.connect(_frame_response)
	aux_request=HTTPRequest.new()
	aux_request.timeout=8
	add_child(aux_request)
	aux_request.request_completed.connect(_aux_response)
	_log("Laboratory ready. Flight paths are scripted; analytics use synthetic data.")
	_step_agents(0)
	_update_camera(0)
	if "--qa" in OS.get_cmdline_user_args():
		var qa=load("res://QA.gd").new()
		add_child(qa)

func material(hex: String, metallic: float=0.0, rough: float=.65, glow: float=0.0) -> StandardMaterial3D:
	var key=hex+str(metallic)+str(rough)+str(glow)
	if mats.has(key): return mats[key]
	var m=StandardMaterial3D.new()
	m.albedo_color=Color(hex)
	m.metallic=metallic
	m.roughness=rough
	if glow>0:
		m.emission_enabled=true
		m.emission=Color(hex)
		m.emission_energy_multiplier=glow
	mats[key]=m
	return m

func box(parent: Node3D, pos: Vector3, scale_v: Vector3, mat: Material) -> MeshInstance3D:
	var n=MeshInstance3D.new()
	var mesh=BoxMesh.new()
	mesh.size=scale_v
	n.mesh=mesh
	n.material_override=mat
	n.position=pos
	parent.add_child(n)
	return n

func cylinder(parent: Node3D, pos: Vector3, radius: float, height: float, mat: Material) -> MeshInstance3D:
	var n=MeshInstance3D.new()
	var mesh=CylinderMesh.new()
	mesh.top_radius=radius
	mesh.bottom_radius=radius
	mesh.height=height
	mesh.radial_segments=12
	n.mesh=mesh
	n.material_override=mat
	n.position=pos
	parent.add_child(n)
	return n

func line3(parent: Node3D, points: PackedVector3Array, color: Color) -> MeshInstance3D:
	var n=MeshInstance3D.new()
	var mesh=ImmediateMesh.new()
	var mat=StandardMaterial3D.new()
	mat.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.albedo_color=color
	mesh.surface_begin(Mesh.PRIMITIVE_LINE_STRIP,mat)
	for p in points: mesh.surface_add_vertex(p)
	mesh.surface_end()
	n.mesh=mesh
	parent.add_child(n)
	return n

func text3(parent: Node3D, text: String, pos: Vector3, size_v: int=28, color: Color=CYAN) -> Label3D:
	var n=Label3D.new()
	n.text=text
	n.position=pos
	n.font_size=size_v
	n.pixel_size=.026
	n.modulate=color
	n.billboard=BaseMaterial3D.BILLBOARD_ENABLED
	n.no_depth_test=false
	parent.add_child(n)
	return n

func _build_world() -> void:
	var world_env=WorldEnvironment.new()
	env=Environment.new()
	env.background_mode=Environment.BG_SKY
	var sky=Sky.new()
	var sky_mat=ProceduralSkyMaterial.new()
	sky_mat.sky_top_color=Color("25446c")
	sky_mat.sky_horizon_color=Color("9ab8c5")
	sky_mat.ground_horizon_color=Color("9ab8c5")
	sky_mat.ground_bottom_color=Color("223d49")
	sky.sky_material=sky_mat
	env.sky=sky
	env.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color=Color("b1cee6")
	env.ambient_light_energy=.30
	env.tonemap_mode=Environment.TONE_MAPPER_LINEAR
	env.fog_enabled=true
	env.fog_light_color=Color("8daeb9")
	env.fog_density=.00035
	world_env.environment=env
	add_child(world_env)
	sun=DirectionalLight3D.new()
	sun.rotation_degrees=Vector3(-38,-35,0)
	sun.light_color=Color("ffddac")
	sun.light_energy=.95
	sun.shadow_enabled=true
	sun.directional_shadow_max_distance=450
	add_child(sun)
	camera=Camera3D.new()
	camera.far=2200
	camera.near=.3
	camera.fov=56
	add_child(camera)
	camera.current=true
	var terrain=MeshInstance3D.new()
	terrain.mesh=preload("res://assets/valley.obj")
	var soil=StandardMaterial3D.new()
	soil.albedo_texture=preload("res://assets/valley.jpg")
	soil.cull_mode=BaseMaterial3D.CULL_DISABLED
	terrain.material_override=soil
	add_child(terrain)
	var water=MeshInstance3D.new()
	var surface=PlaneMesh.new()
	surface.size=Vector2(4000,4000)
	water.mesh=surface
	var ripple=ShaderMaterial.new()
	ripple.shader=preload("res://assets/water.gdshader")
	water.material_override=ripple
	water.position.y=0.8
	add_child(water)
	path_root=Node3D.new()
	add_child(path_root)
	for j in range(6):
		var origin=sites[j]
		box(self,origin,Vector3(190,.5,9),material("56605b"))
		for k in range(20):
			var house=Node3D.new()
			add_child(house)
			house.position=origin+Vector3(-79+(k%10)*17,0,-22 if k<10 else 22)
			var height=rng.randf_range(4,9)
			box(house,Vector3(0,height/2,0),Vector3(11,height,13),material(["b2a291","c2bdac","a29f96"][k%3]))
			for side in [-1,1]:
				var roof=box(house,Vector3(side*3,height+1.2,0),Vector3(7,.5,14.5),material(["894e39","535e61","7b6555"][k%3]))
				roof.rotation.z=-side*.38
				for w in [-3,3]:
					box(house,Vector3(w,height*.63,side*6.53),Vector3(2.1,2,.18),material("354e55"))
			box(house,Vector3(2,height+2.5,2),Vector3(1,3,1),material("69584c"))
		# Riverside relief station with high-visibility tents and supply crates.
		for tent in range(3):
			var hub=origin+Vector3((tent-1)*16,0,43)
			box(self,hub+Vector3(0,1.7,0),Vector3(10,3.4,9),material("dfd7bb"))
			for side in [-1,1]:
				var panel=box(self,hub+Vector3(side*2.7,4.2,0),Vector3(6.2,.24,11),material("e58039"))
				panel.rotation.z=-side*.36
			box(self,hub+Vector3(0,1.5,-4.52),Vector3(2.2,3,.16),material("263a40"))
		for crate in range(9):
			box(self,origin+Vector3(34+(crate%3)*2.8,1,38+int(crate/3)*2.8),Vector3(2.3,2,2.3),material("9c8159"))
		var marker=text3(path_root,site_names[j],origin+Vector3(0,62,0),32,AMBER)
		marker.pixel_size=.35
	box(self,Vector3(0,7.9,120),Vector3(170,1,85),material("434f53"))
	for i in range(30):
		cylinder(self,_home(i),3,.3,material("c69b64"))
	# Trees share geometry and draw calls across the valley.
	var trees=JSON.parse_string(FileAccess.get_file_as_string("res://assets/trees.json"))
	for tier in range(3):
		var canopy=CylinderMesh.new()
		canopy.radial_segments=9
		canopy.top_radius=.4
		canopy.bottom_radius=4.6-tier*.85
		canopy.height=9-tier*1.2
		var mm=MultiMesh.new()
		mm.transform_format=MultiMesh.TRANSFORM_3D
		mm.mesh=canopy
		mm.instance_count=trees.size()
		for j in range(trees.size()):
			var t=trees[j]
			var sz=float(t[3])
			mm.set_instance_transform(j,Transform3D(Basis().scaled(Vector3.ONE*sz), Vector3(t[0],float(t[1])+(4+tier*3)*sz,t[2])))
		var grove=MultiMeshInstance3D.new()
		grove.multimesh=mm
		grove.material_override=material(["304735","394f3b","465b43"][tier])
		add_child(grove)
	label_root=Node3D.new()
	add_child(label_root)
	camera.far=12000
	env.fog_density=.00017
	_set_mode("overview")

func _home(i: int) -> Vector3:
	return Vector3(-64+(i%10)*13,8.5,112+int(i/10)*11)

func _build_agents() -> void:
	for i in range(30):
		var root=Node3D.new()
		root.name="VisualDrone%02d"%(i+1)
		add_child(root)
		box(root,Vector3(0,.1,0),Vector3(1.8,.6,2.3),material("b9c8ce",.65,.3))
		box(root,Vector3(0,.48,-.1),Vector3(1.2,.2,1.4),material("263b4b",.6,.25))
		var rotors: Array=[]
		for x in [-1,1]:
			for z in [-1,1]:
				var arm=box(root,Vector3(x*1.1,0,z*1.1),Vector3(.35,.28,2.6),material("25313d",.7))
				arm.rotation_degrees.y=x*z*45
				cylinder(root,Vector3(x*2.0,.25,z*2.0),.25,.45,material("293c4c",.7))
				var rotor=Node3D.new()
				root.add_child(rotor)
				rotor.position=Vector3(x*2.0,.55,z*2.0)
				box(rotor,Vector3.ZERO,Vector3(2.2,.035,.17),material("5c727a",.5,.4))
				box(rotor,Vector3.ZERO,Vector3(.17,.035,2.2),material("5c727a",.5,.4))
				rotors.append(rotor)
				cylinder(root,Vector3(x*2,.54,z*2),.11,.15,material("49e2cc",.2,.3,.8))
		for x in [-.75,.75]:
			box(root,Vector3(x,-.55,0),Vector3(.1,.8,.1),material("344854",.7))
			box(root,Vector3(x,-.9,0),Vector3(.14,.1,1.7),material("344854",.7))
		var sensor=cylinder(root,Vector3(0,-.65,-.65),.28,.38,material("192733",.5,.2))
		sensor.rotation_degrees.x=70
		if i%3==2:
			box(root,Vector3(0,-.9,0),Vector3(1,.5,.9),material("e2c697"))
			box(root,Vector3(0,-1.16,0),Vector3(.6,.02,.14),material("de5966"))
			box(root,Vector3(0,-1.17,0),Vector3(.14,.02,.6),material("de5966"))
		var label=text3(label_root,"D%02d"%(i+1),Vector3.ZERO,22)
		agents.append({"node":root,"rotors":rotors,"label":label,"state":"READY","battery":100.0,"cycle":-1,
			"fault":false,"id":"D%02d"%(i+1),"role":["SURVEY","INSPECTION","MEDICAL SUPPLY"][i%3],"heading":0.0})
	# One real rendered camera view, shared 3D world; not thirty parallel renders.
	sensor_view=SubViewport.new()
	sensor_view.size=Vector2i(480,270)
	sensor_view.world_3d=get_viewport().world_3d
	sensor_view.render_target_update_mode=SubViewport.UPDATE_ALWAYS
	add_child(sensor_view)
	sensor_camera=Camera3D.new()
	sensor_camera.far=6000
	sensor_camera.fov=72
	sensor_view.add_child(sensor_camera)
	sensor_camera.current=true

func style(bg: Color, border: Color=Color("263d4d"), radius: int=9) -> StyleBoxFlat:
	var s=StyleBoxFlat.new()
	s.bg_color=bg
	s.border_color=border
	s.set_border_width_all(1)
	s.set_corner_radius_all(radius)
	s.content_margin_left=12
	s.content_margin_right=12
	s.content_margin_top=10
	s.content_margin_bottom=10
	return s

func label(parent: Node, text: String, font_size: int=14, color: Color=MUTED) -> Label:
	var n=Label.new()
	n.text=text
	n.add_theme_font_size_override("font_size",font_size)
	n.add_theme_color_override("font_color",color)
	parent.add_child(n)
	return n

func button(parent: Node, text: String, callback: Callable, accent: bool=false) -> Button:
	var n=Button.new()
	n.text=text
	n.custom_minimum_size.y=36
	n.add_theme_stylebox_override("normal",style(Color("174942") if accent else Color("172d3e")))
	n.add_theme_stylebox_override("hover",style(Color("286557"),CYAN))
	n.add_theme_stylebox_override("pressed",style(Color("286557"),CYAN))
	n.add_theme_color_override("font_color",Color("e1edf0"))
	n.add_theme_font_size_override("font_size",13)
	n.pressed.connect(callback)
	parent.add_child(n)
	return n

func tab(name_v: String) -> VBoxContainer:
	var scroll=ScrollContainer.new()
	scroll.name=name_v
	scroll.horizontal_scroll_mode=ScrollContainer.SCROLL_MODE_DISABLED
	tabs.add_child(scroll)
	var margin=MarginContainer.new()
	margin.size_flags_horizontal=Control.SIZE_EXPAND_FILL
	for side in ["left","right","top","bottom"]: margin.add_theme_constant_override("margin_"+side,12)
	scroll.add_child(margin)
	var v=VBoxContainer.new()
	v.size_flags_horizontal=Control.SIZE_EXPAND_FILL
	v.add_theme_constant_override("separation",9)
	margin.add_child(v)
	return v

func rich(parent: Node, height: int) -> RichTextLabel:
	var r=RichTextLabel.new()
	r.custom_minimum_size=Vector2(0,height)
	r.bbcode_enabled=true
	r.add_theme_font_size_override("normal_font_size",13)
	r.add_theme_color_override("default_color",Color("bbced9"))
	parent.add_child(r)
	return r

func _build_ui() -> void:
	var layer=CanvasLayer.new()
	add_child(layer)
	ui=Control.new()
	ui.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	ui.mouse_filter=Control.MOUSE_FILTER_IGNORE
	layer.add_child(ui)
	var theme_v=Theme.new()
	if ResourceLoader.exists("res://assets/DejaVuSans.ttf"):
		theme_v.default_font=load("res://assets/DejaVuSans.ttf")
	theme_v.default_font_size=14
	ui.theme=theme_v
	var top=PanelContainer.new()
	top.set_anchors_and_offsets_preset(Control.PRESET_TOP_WIDE)
	top.offset_left=16
	top.offset_right=-16
	top.offset_top=14
	top.offset_bottom=92
	top.add_theme_stylebox_override("panel",style(Color("091823")))
	ui.add_child(top)
	var row=HBoxContainer.new()
	row.add_theme_constant_override("separation",24)
	top.add_child(row)
	var title=VBoxContainer.new()
	title.size_flags_horizontal=Control.SIZE_EXPAND_FILL
	row.add_child(title)
	label(title,"BELMO  /  SKYFORGE",29,Color("e6f2f2"))
	label(title,"FLOOD RESCUE    /    Mohammad Belal Zaqaibeh    /    Dr. Saleem",12)
	title_status=label(row,"RECORDER / CONNECTING",13,CYAN)
	button(row,"DAY / NIGHT",_toggle_day)
	button(row,"PAUSE [SPACE]",_pause)
	var metrics=HBoxContainer.new()
	metrics.set_anchors_and_offsets_preset(Control.PRESET_TOP_WIDE)
	metrics.offset_left=16
	metrics.offset_right=-16
	metrics.offset_top=102
	metrics.offset_bottom=169
	metrics.add_theme_constant_override("separation",8)
	ui.add_child(metrics)
	for heading in ["VISUAL FLEET","DEMONSTRATION","CLOSED REPORTS","SIMULATION TIME","RECORDED FRAMES","RENDER"]:
		var p=PanelContainer.new()
		p.size_flags_horizontal=Control.SIZE_EXPAND_FILL
		p.add_theme_stylebox_override("panel",style(Color("102433")))
		metrics.add_child(p)
		var v=VBoxContainer.new()
		p.add_child(v)
		label(v,heading,11)
		metric_labels.append(label(v,"--",20,CYAN))
	var side=PanelContainer.new()
	side.anchor_left=1
	side.anchor_right=1
	side.anchor_top=0
	side.anchor_bottom=1
	side.offset_left=-366
	side.offset_right=-16
	side.offset_top=180
	side.offset_bottom=-64
	side.add_theme_stylebox_override("panel",style(Color("0b1925")))
	ui.add_child(side)
	tabs=TabContainer.new()
	tabs.add_theme_font_size_override("font_size",13)
	side.add_child(tabs)
	var ops=tab("OPS")
	label(ops,"RELIEF TRAINING / DEMONSTRATION",12,AMBER)
	button(ops,"START FLOOD RESPONSE",_start,true)
	ticket_picker=OptionButton.new()
	for t in board:
		ticket_picker.add_item("#%02d  %s"%[t.number,site_names[t.site]])
	ops.add_child(ticket_picker)
	ticket_status=label(ops,"",13,AMBER)
	ticket_status.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	button(ops,"FOLLOW ASSIGNED UNIT",func():
		var owner=int(board[ticket_picker.selected].owner)
		if owner>0:
			select_agent(owner)
			_set_mode("follow"))
	button(ops,"VIEW INCIDENT SITE",func():
		_view_site(board[ticket_picker.selected].site))
	var controls=HBoxContainer.new()
	ops.add_child(controls)
	pause_button=button(controls,"PAUSE",_pause)
	pause_button.size_flags_horizontal=Control.SIZE_EXPAND_FILL
	button(controls,"RESET",_reset).size_flags_horizontal=Control.SIZE_EXPAND_FILL
	var speed_row=HBoxContainer.new()
	ops.add_child(speed_row)
	for multiplier in [1.0,2.0,4.0]:
		button(speed_row,"%dx"%int(multiplier),func():time_scale=multiplier).size_flags_horizontal=Control.SIZE_EXPAND_FILL
	label(ops,"SELECTED UNIT",11)
	selected_label=label(ops,"D01",14,Color.WHITE)
	selected_label.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	var modes=HBoxContainer.new()
	ops.add_child(modes)
	button(modes,"TRACK [F]",func():_set_mode("follow")).size_flags_horizontal=Control.SIZE_EXPAND_FILL
	button(modes,"ONBOARD",func():_set_mode("onboard")).size_flags_horizontal=Control.SIZE_EXPAND_FILL
	button(ops,"MARK SELECTED UNAVAILABLE",_toggle_fault)
	feed_label=label(ops,"SIMULATED RGB CAMERA / D01",11,CYAN)
	var feed=TextureRect.new()
	feed.texture=sensor_view.get_texture()
	feed.custom_minimum_size=Vector2(290,165)
	feed.expand_mode=TextureRect.EXPAND_IGNORE_SIZE
	feed.stretch_mode=TextureRect.STRETCH_KEEP_ASPECT_COVERED
	ops.add_child(feed)
	button(ops,"SAVE CAMERA FRAME",_save_camera)
	label(ops,"DEMONSTRATION EVENTS",11)
	log_text=rich(ops,170)
	var fleet=tab("FLEET")
	label(fleet,"30 VISUAL AGENTS / SELECT A UNIT",12,CYAN)
	var grid=GridContainer.new()
	grid.columns=5
	grid.add_theme_constant_override("h_separation",5)
	grid.add_theme_constant_override("v_separation",5)
	fleet.add_child(grid)
	for i in range(30):
		var b=button(grid,"%02d"%(i+1),func():select_agent(i))
		b.custom_minimum_size=Vector2(54,42)
		fleet_buttons.append(b)
	label(fleet,"POSITION OVERVIEW / SYNTHETIC",11)
	mini_plot=Plot.new()
	mini_plot.kind="map"
	fleet.add_child(mini_plot)
	for option in ["Unit labels","Settlement markers","Leader assignment links"]:
		var cb=CheckButton.new()
		cb.text=option
		cb.button_pressed=option!="Leader assignment links"
		cb.toggled.connect(func(value):
			if option=="Unit labels":show_labels=value
			elif option=="Settlement markers":show_trails=value
			else:show_links=value)
		fleet.add_child(cb)
	label(fleet,"Lines connect D01 to units with assigned relief reports.",12).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	var lab_tab=tab("LAB")
	label(lab_tab,"REPRODUCIBLE SYNTHETIC EXPERIMENTS",11,AMBER)
	var input_row=HBoxContainer.new()
	lab_tab.add_child(input_row)
	label(input_row,"Seed",12)
	seed_input=SpinBox.new()
	seed_input.max_value=1000000
	seed_input.value=42
	seed_input.custom_minimum_size.x=100
	input_row.add_child(seed_input)
	label(input_row,"Trials",12)
	trials_input=SpinBox.new()
	trials_input.min_value=1
	trials_input.max_value=200
	trials_input.value=25
	trials_input.custom_minimum_size.x=90
	input_row.add_child(trials_input)
	button(lab_tab,"RUN ANALYTICS / FIFO vs PRIORITY",_run_lab,true)
	lab_text=rich(lab_tab,350)
	label(lab_tab,"DBSCAN / SYNTHETIC DAMAGE REPORTS",11,CYAN)
	cluster_plot=Plot.new()
	lab_tab.add_child(cluster_plot)
	label(lab_tab,"MAD / SYNTHETIC SENSOR READINGS",11,CYAN)
	anomaly_plot=Plot.new()
	anomaly_plot.kind="readings"
	lab_tab.add_child(anomaly_plot)
	button(lab_tab,"EXPORT JSON + CSV + REPORT",_export)
	var ros_tab=tab("ROS")
	label(ros_tab,"ROS 2 / OBSERVED GRAPH",12,CYAN)
	ros_graph=Graph.new()
	ros_tab.add_child(ros_graph)
	ros_text=rich(ros_tab,470)
	label(ros_tab,"34 nodes when optional ROS mode is running: 30 status mirrors + 4 laboratory nodes. Mirrors are telemetry nodes, not flight controllers.",12).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	button(ros_tab,"EXPORT EVIDENCE",_export)
	# Camera tool strip stays over the 3D world.
	var tools=HBoxContainer.new()
	tools.position=Vector2(24,184)
	tools.add_theme_constant_override("separation",6)
	ui.add_child(tools)
	button(tools,"OVERVIEW [H]",func():_set_mode("overview"))
	button(tools,"FREE CAMERA [G]",func():_set_mode("free"))
	button(tools,"TRACK [F]",func():_set_mode("follow"))
	var legend=PanelContainer.new()
	legend.anchor_top=1
	legend.anchor_bottom=1
	legend.offset_left=24
	legend.offset_right=590
	legend.offset_top=-146
	legend.offset_bottom=-74
	legend.add_theme_stylebox_override("panel",style(Color(.035,.08,.12,.92)))
	ui.add_child(legend)
	var notes=VBoxContainer.new()
	legend.add_child(notes)
	label(notes,"KESTREL VALLEY   /   FLOOD RESPONSE   /   16 km²",12,CYAN)
	label(notes,"D01 rescue lead   ·   29 field units   ·   6 settlements",12,Color("d4dfe4"))
	var footer=PanelContainer.new()
	footer.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_WIDE)
	footer.offset_left=16
	footer.offset_right=-16
	footer.offset_top=-52
	footer.offset_bottom=-12
	footer.add_theme_stylebox_override("panel",style(Color("091823")))
	ui.add_child(footer)
	bottom=label(footer,"RMB orbit/look  ·  MMB pan  ·  Wheel zoom  ·  WASD + QE free camera  ·  F track  ·  H home  ·  F11 fullscreen",12)

func _log(message: String) -> void:
	event_id+=1
	events.append({"id":event_id,"time":snappedf(elapsed,.1),"message":message})
	if events.size()>100:events.pop_front()
	if is_instance_valid(log_text):
		var lines=PackedStringArray()
		for e in events.slice(maxi(0,events.size()-20)):
			lines.append("[color=#49e2cc]%6.1fs[/color]  %s"%[float(e.time),e.message])
		log_text.text="\n".join(lines)
		log_text.scroll_to_line(log_text.get_line_count())

func _prepare_board() -> void:
	board.clear()
	for i in range(29):
		board.append({"number":i+1,"site":(i*5)%6,"skill":(i+1)%3,"owner":-1,"status":"QUEUED"})
	for a in agents:a["ticket"]=-1

func _dispatch() -> void:
	agents[0].node.get_node("DispatchDesk").assign_reports(board,agents)

func _start() -> void:
	started=true
	_dispatch()
	paused=false
	_log("Started scripted relief demonstration for 30 visual agents.")

func _pause() -> void:
	paused=!paused
	_log("Demonstration paused." if paused else "Demonstration resumed.")

func _reset() -> void:
	elapsed=0
	started=false
	paused=false
	completed=0
	fault_count=0
	_prepare_board()
	for a in agents:
		a.fault=false
		a.cycle=-1
		a.battery=100.0
	_log("Scene reset; previous evidence events retained with unique IDs.")

func _toggle_fault() -> void:
	var a: Dictionary=agents[selected]
	a.fault=!a.fault
	fault_count+=1
	if started and not a.fault:_dispatch()
	_log(a.id+(" marked unavailable in visual demo." if a.fault else " restored."))

func _toggle_day() -> void:
	night=!night
	sun.light_energy=.08 if night else .95
	env.ambient_light_energy=.12 if night else .30
	env.ambient_light_color=Color("668ec8") if night else Color("b1cee6")
	var sky_mat=env.sky.sky_material as ProceduralSkyMaterial
	sky_mat.sky_top_color=Color("050f28") if night else Color("25446c")
	sky_mat.sky_horizon_color=Color("344863") if night else Color("9ab8c5")
	_log("Night lighting." if night else "Day lighting.")

func select_agent(i: int) -> void:
	selected=clampi(i,0,29)
	if camera_mode=="follow":distance=23

func _view_site(site: int) -> void:
	camera_mode="site"
	center=sites[site]+Vector3(0,5,0)
	distance=94
	pitch=.55
	yaw=-.95

func _set_mode(mode: String) -> void:
	camera_mode=mode
	if mode=="overview":
		center=Vector3(0,20,100)
		distance=2700
		pitch=.50
		yaw=.72
	elif mode=="follow":
		distance=23
		pitch=.35

func _process(delta: float) -> void:
	var dt=minf(delta,.1)
	if started and not paused:elapsed+=dt*time_scale
	_step_agents(dt)
	_update_camera(dt)
	request_accum+=dt
	ui_accum+=dt
	camera_accum+=dt
	if camera_accum>=1.0 and DisplayServer.get_name()!="headless":
		camera_accum=0
		_analyze_camera()
	if request_accum>=.5:
		request_accum=0
		_post_frame()
	if ui_accum>=.25:
		ui_accum=0
		_update_ui()
		_draw_links()

func _agent_position(i: int, t: float) -> Vector3:
	var start=_home(i)+Vector3(0,1.5,0)
	if not started:return start
	if i==0:return start+Vector3(0,120*smoothstep(0,5,t),0)
	if agents[i].ticket<0:return start
	var own_time=maxf(0,t-i*.35)
	var phase=minf(own_time,93)
	var altitude=36.0+(i%5)*3.2+int(i/5)*1.8
	var target=sites[board[agents[i].ticket].site]+Vector3((i%5-2)*9,altitude,(i%3)*6)
	var high=start+Vector3(0,altitude,0)
	if phase<5:return start.lerp(high,smoothstep(0,5,phase))
	if phase<30:return high.lerp(target,smoothstep(5,30,phase))
	if phase<55:
		var p=target
		p.x+=sin((phase-30)*.3)*2
		p.z+=cos((phase-30)*.3)*2
		return p
	if phase<80:return target.lerp(high,smoothstep(55,80,phase))
	if phase<86:return high.lerp(start,smoothstep(80,86,phase))
	return start

func _step_agents(dt: float) -> void:
	for i in range(agents.size()):
		var a: Dictionary=agents[i]
		var n: Node3D=a.node
		if not a.fault:
			var pos=_agent_position(i,elapsed)
			var next=_agent_position(i,elapsed+.08)
			var velocity=next-pos
			n.position=pos
			if velocity.length()>.015:
				a.heading=atan2(-velocity.x,-velocity.z)
				n.rotation.y=lerp_angle(n.rotation.y,a.heading,minf(1,dt*4))
				n.rotation.x=clampf(-velocity.length()*.4,-.16,.16)
			else:n.rotation.x=lerpf(n.rotation.x,0,minf(1,dt*3))
			var own=maxf(0,elapsed-i*.35)
			var phase=minf(own,93)
			var state_v="READY"
			if started:
				if phase<5:state_v="TAKEOFF DEMO"
				elif phase<30:state_v="OUTBOUND DEMO"
				elif phase<55:state_v=a.role+" DEMO"
				elif phase<80:state_v="RETURN DEMO"
				elif phase<86:state_v="LANDING DEMO"
				else:state_v="CHARGING DEMO"
				if i==0:
					state_v="COORDINATING"
				elif a.ticket<0:
					state_v="STANDBY"
				else:
					var ticket=board[a.ticket]
					if phase>=30 and ticket.status=="ASSIGNED":
						ticket.status="ON SITE"
					if phase>=55 and ticket.status=="ON SITE":
						ticket.status="COMPLETE"
						completed+=1
						_log("%s closed #%02d / %s"%[a.id,ticket.number,missions[ticket.skill]])
				if not paused:
					a.battery=clampf(float(a.battery)+(1.2 if phase>=86 else -.045)*dt*time_scale,0,100)
			a.state=state_v
		else:a.state="UNAVAILABLE"
		for rotor in a.rotors:
			if started and not paused and not a.fault:rotor.rotation.y+=dt*55
		var name_label: Label3D=a.label
		name_label.position=n.position+Vector3(0,3.2,0)
		name_label.visible=show_labels or i==selected
		name_label.modulate=Color("ff7e91") if a.fault else (AMBER if i==selected else CYAN)
	path_root.visible=show_trails

func _update_camera(dt: float) -> void:
	var a: Dictionary=agents[selected]
	var target: Vector3=a.node.position
	var heading=float(a.heading)
	var direction=Vector3(-sin(heading),0,-cos(heading))
	sensor_camera.position=target+Vector3(0,-.4,0)+direction*1.7
	sensor_camera.look_at(target+direction*35+Vector3(0,-22,0))
	if camera_mode=="onboard":
		camera.position=target+direction*2.8+Vector3(0,.7,0)
		camera.look_at(target+direction*35+Vector3(0,-10,0))
		return
	if camera_mode=="free":
		var move=Vector3.ZERO
		if Input.is_physical_key_pressed(KEY_W):move.z-=1
		if Input.is_physical_key_pressed(KEY_S):move.z+=1
		if Input.is_physical_key_pressed(KEY_A):move.x-=1
		if Input.is_physical_key_pressed(KEY_D):move.x+=1
		if Input.is_physical_key_pressed(KEY_Q):move.y-=1
		if Input.is_physical_key_pressed(KEY_E):move.y+=1
		camera.position+=camera.basis*move*dt*35*(3 if Input.is_physical_key_pressed(KEY_SHIFT) else 1)
		camera.position.y=maxf(camera.position.y,1.5)
		return
	var focus=target if camera_mode=="follow" else center
	var offset=Vector3(cos(yaw)*cos(pitch),sin(pitch),sin(yaw)*cos(pitch))*distance
	camera.position=focus+offset
	camera.look_at(focus)
	camera.h_offset=0 if camera_mode=="follow" else distance*.10

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventMouseMotion:
		if Input.is_mouse_button_pressed(MOUSE_BUTTON_RIGHT):
			if camera_mode=="free":
				camera.rotation.y-=event.relative.x*.004
				camera.rotation.x=clampf(camera.rotation.x-event.relative.y*.004,-1.5,1.5)
			else:
				yaw-=event.relative.x*.005
				pitch=clampf(pitch+event.relative.y*.004,.08,1.5)
		elif Input.is_mouse_button_pressed(MOUSE_BUTTON_MIDDLE):
			if camera_mode=="follow":center=agents[selected].node.position
			camera_mode="overview"
			var shift=(-camera.basis.x*event.relative.x+camera.basis.y*event.relative.y)*distance*.0013
			shift.y=0
			center+=shift
	elif event is InputEventMouseButton and event.pressed:
		if event.button_index==MOUSE_BUTTON_WHEEL_UP:distance=clampf(distance*.88,8,6000)
		elif event.button_index==MOUSE_BUTTON_WHEEL_DOWN:distance=clampf(distance*1.13,8,6000)
		elif event.button_index==MOUSE_BUTTON_LEFT:
			var best=30.0
			for i in range(agents.size()):
				var pos: Vector3=agents[i].node.position
				if camera.is_position_behind(pos):continue
				var d=camera.unproject_position(pos).distance_to(event.position)
				if d<best:
					best=d
					select_agent(i)
	elif event is InputEventKey and event.pressed and not event.echo:
		if event.keycode==KEY_H:_set_mode("overview")
		elif event.keycode==KEY_F:_set_mode("follow")
		elif event.keycode==KEY_G:_set_mode("free")
		elif event.keycode==KEY_SPACE:_pause()
		elif event.keycode==KEY_F11:DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_WINDOWED if DisplayServer.window_get_mode()==DisplayServer.WINDOW_MODE_FULLSCREEN else DisplayServer.WINDOW_MODE_FULLSCREEN)

func _telemetry() -> Array:
	var out: Array=[]
	for a in agents:
		var p: Vector3=a.node.position
		out.append({"id":a.id,"role":a.role,"state":a.state,"x":p.x,"y":p.y,"z":p.z,"battery":a.battery})
	return out

func _post_frame() -> void:
	if request_busy:return
	var frame={"sim_time":elapsed,"started":started,"paused":paused,"completed":completed,
		"selected":agents[selected].id,"leader":"D01","incidents":board,"model":"flood relief animation","agents":_telemetry(),"events":events,"camera_stats":camera_stats}
	var result=request.request(api_url+"/frame",["Content-Type: application/json"],HTTPClient.METHOD_POST,JSON.stringify(frame))
	request_busy=result==OK

func _frame_response(_result: int, code: int, _headers: PackedStringArray, body: PackedByteArray) -> void:
	request_busy=false
	api_connected=code==200
	if not api_connected:
		ros_connected=false
		ros_info={}
		return
	var parsed=JSON.parse_string(body.get_string_from_utf8())
	if not parsed is Dictionary:return
	snapshot_count+=1
	lab=parsed.get("lab",{})
	ros_connected=parsed.get("ros_connected",false)
	ros_info=parsed.get("ros",{})
	for command in parsed.get("commands",[]):
		match command.get("name",""):
			"start":_start()
			"pause":
				if not paused:_pause()
			"resume":
				if paused:_pause()
			"reset":_reset()

func _aux(path: String, body: Dictionary) -> void:
	var result=aux_request.request(api_url+path,["Content-Type: application/json"],HTTPClient.METHOD_POST,JSON.stringify(body))
	if result!=OK:_log("Request busy; wait for the current experiment.")

func _run_lab() -> void:
	_aux("/lab",{"seed":int(seed_input.value),"trials":int(trials_input.value)})
	_log("Requested reproducible laboratory analysis.")

func _export() -> void:
	_aux("/export",{})

func _aux_response(_result: int, code: int, _headers: PackedStringArray, body: PackedByteArray) -> void:
	if code!=200:
		_log("Recorder request failed. Start RUN.sh and check its terminal.")
		return
	var value=JSON.parse_string(body.get_string_from_utf8())
	if value is Dictionary and value.has("path"):
		_log("Evidence saved: "+value.path)
	else:_log("Laboratory results updated; open LAB.")

func _save_camera() -> void:
	await RenderingServer.frame_post_draw
	var folder="user://camera_frames"
	DirAccess.make_dir_recursive_absolute(folder)
	var file=folder+"/"+agents[selected].id+"_"+str(Time.get_unix_time_from_system()).replace(".","_")+".png"
	var result=sensor_view.get_texture().get_image().save_png(file)
	_log("Camera saved: "+ProjectSettings.globalize_path(file) if result==OK else "Camera save failed.")

func _analyze_camera() -> void:
	# Simple pixel statistics on the actual rendered RGB view, no semantic detector.
	var image=sensor_view.get_texture().get_image()
	if image==null or image.is_empty():return
	image.resize(64,36,Image.INTERPOLATE_BILINEAR)
	var luma=PackedFloat32Array()
	var mean=0.0
	var bright=0
	var changes=0
	var comparable=previous_camera==selected and previous_luma.size()==2304
	for y in range(36):
		for x in range(64):
			var color=image.get_pixel(x,y)
			var value=.2126*color.r+.7152*color.g+.0722*color.b
			luma.append(value)
			mean+=value
			if value>.65:bright+=1
			if comparable and absf(value-previous_luma[y*64+x])>.12:changes+=1
	camera_stats={"source":"rendered simulated RGB camera","agent":agents[selected].id,
		"mean_luma":mean/2304.0,"bright_fraction":bright/2304.0,
		"changed_fraction":changes/2304.0 if comparable else -1,
		"semantic_damage_detection":false}
	previous_camera=selected
	previous_luma=luma

func _update_ui() -> void:
	var available=0
	for a in agents:
		if not a.fault:available+=1
	metric_labels[0].text="%d / 30"%available
	metric_labels[1].text="PAUSED" if paused else ("RUNNING" if started else "READY")
	metric_labels[2].text=str(completed)
	metric_labels[3].text="%.1f s / %dx"%[elapsed,int(time_scale)]
	metric_labels[4].text=str(snapshot_count)
	metric_labels[5].text="%d FPS"%Engine.get_frames_per_second()
	title_status.text=("RECORDER ONLINE" if api_connected else "RECORDER OFFLINE")+"  /  "+("ROS 2 LIVE" if ros_connected else "ROS 2 NOT RUNNING")
	title_status.add_theme_color_override("font_color",CYAN if api_connected else AMBER)
	pause_button.text="RESUME" if paused else "PAUSE"
	var a: Dictionary=agents[selected]
	selected_label.text="%s  /  %s\n%s   •   Battery %.1f%%\nSite: %s"%[a.id,a.role,a.state,float(a.battery),(site_names[board[a.ticket].site] if a.ticket>=0 else "Command apron")]
	var ticket=board[ticket_picker.selected]
	ticket_status.text="%s / %s\n%s"%[missions[ticket.skill],ticket.status,("D01 → "+agents[ticket.owner].id+" / matching role available") if ticket.owner>=1 else "Waiting for D01"]
	feed_label.text="SIMULATED RGB CAMERA / "+a.id
	if not camera_stats.is_empty() and camera_stats.get("agent","")==a.id:
		feed_label.text+="\nBrightness %.2f / Pixel change %.1f%%"%[float(camera_stats.mean_luma),maxf(0,float(camera_stats.changed_fraction))*100]
	for i in range(fleet_buttons.size()):
		fleet_buttons[i].add_theme_color_override("font_color",AMBER if i==selected else (Color("f9758c") if agents[i].fault else CYAN))
	mini_plot.agents=_telemetry()
	mini_plot.selected=selected
	mini_plot.queue_redraw()
	if not lab.is_empty():
		var fifo: Dictionary=lab.monte_carlo.fifo
		var priority: Dictionary=lab.monte_carlo.priority
		lab_text.text="[color=#49e2cc]EXECUTED ANALYSIS / seed %d / %d trials[/color]\n\n"%[int(lab.seed),int(lab.trials)]
		lab_text.text+="[b]Depot service queue benchmark[/b]\nUrgent request wait, Monte Carlo mean:\nFIFO: %.2f s\nPriority: %.2f s\n\n"%[float(fifo.urgent_wait.mean),float(priority.urgent_wait.mean)]
		lab_text.text+="Overall wait: FIFO %.2f / Priority %.2f s\nPriority can increase nonurgent waiting.\n\n"%[float(fifo.mean_wait.mean),float(priority.mean_wait.mean)]
		lab_text.text+="DBSCAN: %d clusters / %d noise points\nMAD: %d sensor outliers\nBayes observation probability: %.3f\nOLS regression RMSE: %.3f\nPareto: %d nondominated alternatives\nSensitivity: depot service bays 2..5\n\n"%[int(lab.dbscan.clusters),int(lab.dbscan.noise),lab.anomaly.indices.size(),float(lab.bayes.probability),float(lab.regression.rmse),lab.pareto.indices.size()]
		lab_text.text+="[color=#f4b964]All laboratory samples are synthetic. Queue results do not measure flight autonomy. Bayesian model assumes independent observations.[/color]"
		cluster_plot.data=lab
		cluster_plot.queue_redraw()
		anomaly_plot.data=lab
		anomaly_plot.queue_redraw()
	else:lab_text.text="Recorder not connected. Start with RUN.sh to execute the laboratory algorithms."
	ros_graph.graph=ros_info
	ros_graph.connected=ros_connected
	ros_graph.queue_redraw()
	if ros_connected:
		ros_text.text="[color=#49e2cc]OBSERVED ROS GRAPH / LIVE[/color]\n\n"
		for name_v in ros_info.get("nodes",[]):ros_text.text+=str(name_v)+"\n"
		ros_text.text+="\n[b]Observed topic edges[/b]\n"
		for edge in ros_info.get("edges",[]):
			ros_text.text+=str(edge.get("topic",""))+"\n  "+str(edge.get("publishers",[]))+" -> "+str(edge.get("subscribers",[]))+"\n"
	else:
		ros_text.text="[color=#f4b964]ROS 2 IS NOT RUNNING[/color]\n\nThe 3D laboratory can run without ROS.\n\nFor real ROS topics, services, actions and observed node connections:\n\n1. bash BUILD_ROS.sh\n2. bash RUN_ROS.sh\n3. bash INSPECT_ROS.sh\n\nExpected architecture (not a live graph):\ntelemetry -> /skyforge/fleet\n30 status mirrors subscribe to fleet\nanalytics subscribes to fleet\nexperiments runs offline benchmark action\ngraph_monitor observes actual endpoints\n\nNo live ROS nodes are claimed in standalone mode."

func _draw_links() -> void:
	if is_instance_valid(link_mesh):link_mesh.queue_free()
	if not show_links or not started or completed==board.size():return
	if not board.any(func(t):return t.owner>0):return
	var mesh=ImmediateMesh.new()
	var mat=StandardMaterial3D.new()
	mat.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.albedo_color=Color("4fa5ad")
	mesh.surface_begin(Mesh.PRIMITIVE_LINES,mat)
	for t in board:
		if t.owner>0:
			mesh.surface_add_vertex(agents[0].node.position)
			mesh.surface_add_vertex(agents[t.owner].node.position)
	mesh.surface_end()
	link_mesh=MeshInstance3D.new()
	link_mesh.mesh=mesh
	add_child(link_mesh)
