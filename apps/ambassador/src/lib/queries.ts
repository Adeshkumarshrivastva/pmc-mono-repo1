export async function getMediaDevices() {
  const mediaDevices = await navigator.mediaDevices.enumerateDevices()
  const audioDevices = mediaDevices.filter(
    (device) => device.kind === 'audioinput' && device.deviceId !== '',
  )
  const videoDevices = mediaDevices.filter(
    (device) => device.kind === 'videoinput' && device.deviceId !== '',
  )
  return { audioDevices, videoDevices }
}

export async function requestDevicePermissions(
  mediaConstraints: MediaStreamConstraints = { audio: true, video: true },
) {
  return navigator.mediaDevices.getUserMedia(mediaConstraints)
}

export async function checkIfNeedPermissions() {
  const micPermissions = await navigator.permissions.query(
    { name: 'microphone' } as unknown as PermissionDescriptor,
  )
  const camPermissions = await navigator.permissions.query(
    { name: 'camera' } as unknown as PermissionDescriptor,
  )
  if (
    [micPermissions.state, camPermissions.state].some(
      (state) => state === 'denied',
    )
  ) {
    return true
  }
  return false
}
