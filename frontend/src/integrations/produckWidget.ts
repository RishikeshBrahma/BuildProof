const sdkKey = import.meta.env.VITE_PRODUCK_SDK_KEY?.trim()

if (sdkKey && !document.querySelector('script[data-buildproof-produck-widget]')) {
  const widgetScript = document.createElement('script')
  widgetScript.src = 'https://tryproduck.com/sdk/v1.js'
  widgetScript.dataset.project = sdkKey
  widgetScript.dataset.buildproofProduckWidget = ''
  widgetScript.defer = true

  document.body.append(widgetScript)
}
