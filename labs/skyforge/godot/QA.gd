extends Node

var failures: Array = []
var scene: Node
var rendered := false
var folder := ""

func check(condition: bool, message: String) -> void:
	if not condition:
		failures.append(message)
		push_error(message)

func _ready() -> void:
	scene=get_parent()
	rendered=DisplayServer.get_name()!="headless"
	folder=ProjectSettings.globalize_path("res://../evidence")
	DirAccess.make_dir_recursive_absolute(folder)
	await get_tree().create_timer(1).timeout
	check(scene.agents.size()==30,"Expected thirty agents")
	var ids={}
	for a in scene.agents:
		ids[a.id]=true
	check(ids.size()==30,"Expected unique identities")
	for i in range(30):
		scene.fleet_buttons[i].pressed.emit()
		check(scene.selected==i,"Fleet button selected wrong agent")
	scene.select_agent(0)
	scene.agents[0].fault=true
	scene._start()
	check(scene.board.all(func(t):return t.owner==-1),"Dispatch must wait for D01")
	scene.agents[0].fault=false
	scene._dispatch()
	var owners={}
	for t in scene.board:
		owners[t.owner]=true
		check(t.owner>0 and t.owner%3==t.skill,"Role matching")
	check(owners.size()==29,"Unique ownership")
	scene.ticket_picker.select(3)
	scene._update_ui()
	check("D01" in scene.ticket_status.text,"Assignment explanation missing")
	scene.elapsed=43
	scene._step_agents(.02)
	scene._update_ui()
	scene._post_frame()
	var deadline=Time.get_ticks_msec()+20000
	while scene.snapshot_count==0 and Time.get_ticks_msec()<deadline:
		await get_tree().process_frame
	check(scene.agents[0].node.position.y>30,"Drone should be airborne")
	check(scene.snapshot_count>0,"Recorder did not acknowledge frames")
	check(scene.lab.has("monte_carlo"),"Laboratory data missing")
	check(not scene.ros_connected,"QA expects ROS to be absent, not falsely connected")
	scene.paused=true
	await save_image("01_overview.png")
	scene.select_agent(12)
	scene._set_mode("follow")
	scene._update_camera(.02)
	await save_image("02_follow.png")
	scene._view_site(3)
	scene._update_camera(.02)
	await save_image("07_village.png")
	scene.tabs.current_tab=1
	scene.show_links=true
	scene._draw_links()
	await save_image("03_fleet.png")
	scene._set_mode("overview")
	scene.tabs.current_tab=2
	scene._update_ui()
	await save_image("04_laboratory.png")
	scene.tabs.current_tab=3
	await save_image("05_ros_standalone.png")
	scene._toggle_day()
	scene.tabs.current_tab=0
	await save_image("06_night.png")
	if rendered:
		scene._analyze_camera()
		check(scene.camera_stats.has("mean_luma"),"Actual rendered camera analysis missing")
		check(scene.camera_stats.get("semantic_damage_detection",true)==false,"No semantic detector should be claimed")
	scene._toggle_fault()
	check(scene.agents[12].fault,"Fault toggle did not apply")
	scene._step_agents(.02)
	check(scene.agents[12].state=="UNAVAILABLE","Fault state missing")
	scene._toggle_fault()
	scene.elapsed=70
	scene._step_agents(.02)
	check(scene.completed==29,"Expected completed synthetic visits")
	var before=scene.elapsed
	scene._process(.03)
	check(is_equal_approx(scene.elapsed,before),"Pause must freeze simulation time")
	scene._reset()
	check(scene.completed==0 and not scene.started,"Reset failed")
	scene._step_agents(.02)
	check(scene.agents[0].node.position.y<11,"Reset should restore landing pads")
	scene.ros_connected=true
	scene._frame_response(0,0,PackedStringArray(),PackedByteArray())
	check(not scene.ros_connected,"Recorder disconnect must clear stale ROS live state")
	var file=FileAccess.open(folder.path_join("godot_qa_render.json" if rendered else "godot_qa_headless.json"),FileAccess.WRITE)
	file.store_string(JSON.stringify({"passed":failures.is_empty(),"failures":failures,"rendered":rendered,"agents":30,"recorder_frames":scene.snapshot_count},"  "))
	file.close()
	print("SKYFORGE_QA "+JSON.stringify({"passed":failures.is_empty(),"failures":failures,"rendered":rendered}))
	get_tree().quit(0 if failures.is_empty() else 1)

func save_image(name_v: String) -> void:
	if not rendered:return
	scene._update_ui()
	for _i in range(3):await get_tree().process_frame
	await RenderingServer.frame_post_draw
	var result=get_viewport().get_texture().get_image().save_png(folder.path_join(name_v))
	check(result==OK,"Screenshot failed: "+name_v)
