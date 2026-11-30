import { damp, tuning } from "../gameplay/motion.mjs";

const kennyClips = {
  Unarmed_Idle: "Idle",
  Walking_A: "Walking",
  Running_A: "Running",
  Jump_Idle: "Regular_Jump",
  Idle: "Idle", Walk: "Walking", Run: "Running",
  JumpStart: "Regular_Jump", JumpLoop: "Regular_Jump", Fall: "Regular_Jump", Land: "Regular_Jump",
  Interact: "Idle", Celebrate: "Idle",
};

function relaxedIdle(T, model, clip) {
  // Start from the rig's planted feet and square hips. Lower both arms
  // from the bind pose, then add a small breath through the upper chest.
  const duration = 3.6;
  const times = [0, .9, 1.8, 2.7, duration];
  const roll = new T.Vector3(0, 0, 1);
  const pitch = new T.Vector3(1, 0, 0);
  const tracks = clip.tracks.map(track => {
    const { nodeName, propertyName } = T.PropertyBinding.parseTrackName(track.name);
    const bone = model.getObjectByName(nodeName);
    const rest = bone?.[propertyName];
    if (!rest?.toArray) return track.clone();

    const arm = /LeftArm$/.test(nodeName) ? -1 : /RightArm$/.test(nodeName) ? 1 : 0;
    const chest = /Spine2$/.test(nodeName);
    const standing = rest.clone();
    if (propertyName === "quaternion" && (arm || chest)) {
      const parent = bone.parent.getWorldQuaternion(new T.Quaternion()).invert();
      if (arm) {
        const axis = roll.clone().applyQuaternion(parent);
        standing.premultiply(new T.Quaternion().setFromAxisAngle(axis, arm * .29));
      }
      if (chest) {
        const axis = pitch.clone().applyQuaternion(parent);
        const breath = new T.Quaternion();
        const values = times.flatMap((_, i) => {
          const angle = -.011 * (1 - Math.cos(i * Math.PI / 2)) / 2;
          return breath.setFromAxisAngle(axis, angle).multiply(standing).toArray();
        });
        return new track.constructor(track.name, times, values);
      }
    }
    return new track.constructor(track.name, [0, duration], [...standing.toArray(), ...standing.toArray()]);
  });
  return new T.AnimationClip(clip.name, duration, tracks);
}

function mountActor(T, model, size) {
  const root = new T.Group();
  const pivot = new T.Group();
  const bounds = new T.Box3().setFromObject(model);
  const center = bounds.getCenter(new T.Vector3());
  pivot.scale.setScalar(size / (bounds.max.y - bounds.min.y));
  model.position.set(-center.x, -bounds.min.y, -center.z);
  pivot.add(model);
  root.add(pivot);
  model.traverse(node => {
    if (node.isMesh) node.castShadow = true;
  });
  return { root, mixer: new T.AnimationMixer(model) };
}

export function makeActors(T, kenny, phoenix) {
  const { root: hero, mixer: heroMixer } = mountActor(T, kenny.scene, 1.7);
  hero.traverse(node=>{
    if(!node.isMesh)return;
    node.receiveShadow=true;
    // The exported normal map exaggerates small creases around the eyes and cheeks.
    if(node.material.normalMap)node.material.normalScale.multiplyScalar(.55);
  });
  const { root: mascot, mixer: mascotMixer } = mountActor(T, phoenix.scene, 1.05);
  const actions = {};
  for (const clip of kenny.animations) {
    if (Object.values(kennyClips).includes(clip.name)) {
      actions[clip.name]=heroMixer.clipAction(clip.name==="Idle"?relaxedIdle(T,kenny.scene,clip):clip);
    }
  }
  const jump = actions.Regular_Jump;
  jump.setLoop(T.LoopOnce, 1);
  jump.clampWhenFinished = true;
  const hover = phoenix.animations.find(clip => clip.name === "Hover");
  mascotMixer.clipAction(hover).play();

  let head;
  kenny.scene.traverse(node => {
    if (node.isBone && /^mixamorig:?Head$/.test(node.name)) head = node;
  });
  const lookOffset = new T.Quaternion();
  const baseHead = new T.Quaternion();
  const tilt = new T.Euler();
  const worldHead = new T.Quaternion();
  const faceDirection = new T.Vector3();
  const localForward = new T.Vector3(0,0,1);
  if(head)localForward.applyQuaternion(head.getWorldQuaternion(worldHead).invert());
  let current, mood = "", moodLeft = 0, time = 0;
  let previousState="", playback=1;

  function react(nextMood, duration = 1) {
    mood = nextMood;
    moodLeft = duration;
  }

  function faceHeading() {
    if(!head)return hero.rotation.y;
    faceDirection.copy(localForward).applyQuaternion(head.getWorldQuaternion(worldHead));
    return Math.atan2(faceDirection.x,faceDirection.z);
  }

  function pose(name, dt, speed) {
    const next = actions[kennyClips[name]];
    if (current !== next) {
      if (current) {
        current.fadeOut(tuning.blend);
        next.reset().fadeIn(tuning.blend).play();
      } else {
        next.play();
      }
      current = next;
      playback=1;
    }
    if(next===jump){
      if(name==="Fall"&&previousState!==name)jump.time=Math.max(jump.time,jump.getClip().duration*.50);
      if(name==="Land"&&previousState!==name)jump.time=Math.max(jump.time,jump.getClip().duration*.83);
      jump.setEffectiveTimeScale(jump.getClip().duration/.92);
    }else if(speed!==undefined && (name==="Walk"||name==="Run")){
      const nominal=name==="Run"?tuning.run:tuning.walk;
      playback=damp(playback,T.MathUtils.clamp(speed/nominal,.66,1.18),.20,dt);
      next.setEffectiveTimeScale(playback);
    }
    previousState=name;

    if (head && time > 0) head.quaternion.copy(baseHead);
    heroMixer.update(dt);
    time += dt;
    const weight = Math.min(1, moodLeft * 4);
    const curious = mood === "thinking" ? weight : 0;
    const delighted = mood === "delighted" ? weight : 0;
    if (head) {
      baseHead.copy(head.quaternion);
      tilt.set(-.12 * curious + .04 * delighted * Math.sin(time * 11),
        -.14 * curious, .13 * curious - .15 * delighted);
      head.quaternion.multiply(lookOffset.setFromEuler(tilt));
    }
    moodLeft = Math.max(0, moodLeft - dt);
  }

  // Sample an idle frame so camera framing uses the animated pose.
  pose("Unarmed_Idle", .15);
  return { hero, mascot, pose, react, faceHeading, animateCompanion: dt => mascotMixer.update(dt) };
}
